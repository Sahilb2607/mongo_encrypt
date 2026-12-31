import User from "../models/user.models.js";
import crypto from "crypto";
import bcrypt from "bcrypt";
import redis from "../shared/redis.js";

import {
  encryptData,
  decryptData,
  generateLookupHash,
  generatePrefixHashes,
  normalizeValue,
} from "../utils/encryption.js";

const SESSION_EXPIRY = 7 * 24 * 60 * 60;

const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: SESSION_EXPIRY * 1000,
  };
};

const getClearCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
};

const getEncryptedProfile = (user) => {
  return {
    name: {
      iv: user.name.iv,
      authTag: user.name.authTag,
      ciphertext: user.name.ciphertext,
    },

    email: {
      iv: user.email.iv,
      authTag: user.email.authTag,
      ciphertext: user.email.ciphertext,
    },

    phone: {
      iv: user.phone.iv,
      authTag: user.phone.authTag,
      ciphertext: user.phone.ciphertext,
    },

    city: {
      iv: user.city.iv,
      authTag: user.city.authTag,
      ciphertext: user.city.ciphertext,
    },
  };
};

const decryptProfile = (profile) => {
  return {
    name: decryptData(profile.name),
    email: decryptData(profile.email),
    phone: decryptData(profile.phone),
    city: decryptData(profile.city),
  };
};

export const createUser = async (req, res) => {
  try {
    const { name, email, phone, city, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof city !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !city.trim() ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message:
          "All fields are required. Password must contain at least 8 characters and be at most 72 bytes.",
      });
    }

    const normalizedEmail = normalizeValue(email);
    const normalizedPhone = phone.trim();
    const emailHash = generateLookupHash("email", normalizedEmail);
    const existingUser = await User.findOne({
      emailHash,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already exists",
      });
    }
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: encryptData(name.trim()),

      email: encryptData(normalizedEmail),

      phone: encryptData(normalizedPhone),

      city: encryptData(city.trim()),

      passwordHash,

      emailHash,

      phoneHash: generateLookupHash("phone", normalizedPhone),

      namePrefixes: generatePrefixHashes("name", name),

      cityPrefixes: generatePrefixHashes("city", city),
    });

    return res.status(201).json({
      message: "User registered successfully",
      userId: user._id,
    });
  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email or phone already exists",
      });
    }

    return res.status(500).json({
      message: "Registration failed",
    });
  }
};
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const { clientSharedSecret } = req;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !Buffer.isBuffer(clientSharedSecret) ||
      clientSharedSecret.length !== 32 ||
      !email.trim() ||
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Email, password, and encrypted request are required",
      });
    }

    const normalizedEmail = normalizeValue(email);

    const emailHash = generateLookupHash("email", normalizedEmail);

    const user = await User.findOne({
      emailHash,
    }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }
    const encryptedProfile = getEncryptedProfile(user);
    const userPayload = {
      _id: user._id.toString(),
      ...decryptProfile(encryptedProfile),
    };
    const userId = user._id.toString();
    const sessionId = crypto.randomUUID();
    const previousSessionId = await redis.get(`active-session:${userId}`);

    if (previousSessionId && previousSessionId !== sessionId) {
      await redis.del(
        `session:${previousSessionId}`,
        `active-session:${userId}`,
      );
    }
    await redis.set(`active-session:${userId}`, sessionId, {
      ex: SESSION_EXPIRY,
    });

    await redis.set(
      `session:${sessionId}`,
      {
        userId: user._id.toString(),
        profile: encryptedProfile,
      },
      {
        ex: SESSION_EXPIRY,
      },
    );
    res.cookie("session", sessionId, getCookieOptions());

    return res.status(200).json({
      message: "Login successful",
      user: userPayload,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};

export const getCurrentUser = async (req, res) => {
  try {
    const { userId } = req.user;

    return res.status(200).json({
      message: "Current user fetched successfully",
      user: {
        _id: userId,
      },
    });
  } catch (error) {
    console.error("Current user error:", error);

    return res.status(500).json({
      message: "Could not fetch current user",
    });
  }
};

export const createRecord = async (req, res) => {
  try {
    const { name, email, phone, city } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof city !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !city.trim()
    ) {
      return res.status(400).json({
        message: "All fields are required and must be strings",
      });
    }

    const normalizedEmail = normalizeValue(email);
    const normalizedPhone = phone.trim();
    const emailHash = generateLookupHash("email", normalizedEmail);
    const phoneHash = generateLookupHash("phone", normalizedPhone);
    const account = await User.findById(req.user.userId);

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    if (
      account.records.some(
        (record) =>
          record.emailHash === emailHash || record.phoneHash === phoneHash,
      )
    ) {
      return res.status(409).json({
        message:
          "A record with this email or phone already exists in your vault",
      });
    }

    account.records.push({
      name: encryptData(name.trim()),
      email: encryptData(normalizedEmail),
      phone: encryptData(normalizedPhone),
      city: encryptData(city.trim()),
      emailHash,
      phoneHash,
      namePrefixes: generatePrefixHashes("name", name),
      cityPrefixes: generatePrefixHashes("city", city),
    });
    await account.save();

    return res.status(201).json({
      message: "Record added securely",
      recordId: account.records[account.records.length - 1]._id,
    });
  } catch (error) {
    console.error("Record creation error:", error);

    return res.status(500).json({
      message: "Could not add record",
    });
  }
};

export const logout = async (req, res) => {
  try {
    const sessionId = req.cookies?.session;

    if (sessionId) {
      await redis.del(`session:${sessionId}`);
    }

    res.clearCookie("session", getClearCookieOptions());

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      message: "Logout failed",
    });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const {
      startRow = 0,
      endRow = 10,
      sortModel = [],
      filterModel = {},
    } = req.body;
    const sortableFields = new Set(["name", "email", "phone", "city"]);

    if (
      !Number.isInteger(startRow) ||
      !Number.isInteger(endRow) ||
      startRow < 0 ||
      endRow <= startRow ||
      endRow - startRow > 100 ||
      !Array.isArray(sortModel) ||
      sortModel.length > 4 ||
      !filterModel ||
      typeof filterModel !== "object" ||
      Array.isArray(filterModel)
    ) {
      return res.status(400).json({
        message: "Invalid page, sort, or filter parameters",
      });
    }

    const filters = [];

    for (const [field, model] of Object.entries(filterModel)) {
      const isPrefixField = field === "name" || field === "city";
      const isExactField = field === "email" || field === "phone";

      if (
        (!isPrefixField && !isExactField) ||
        !model ||
        typeof model !== "object" ||
        model.filterType !== "text" ||
        typeof model.filter !== "string" ||
        !model.filter.trim() ||
        model.type !== (isPrefixField ? "startsWith" : "equals")
      ) {
        return res.status(400).json({
          message: `Invalid filter for ${field}`,
        });
      }

      filters.push({
        field,
        hash: generateLookupHash(field, model.filter),
      });
    }

    for (const sort of sortModel) {
      if (
        !sort ||
        !sortableFields.has(sort.colId) ||
        (sort.sort !== "asc" && sort.sort !== "desc")
      ) {
        return res.status(400).json({
          message: "Invalid sort parameters",
        });
      }
    }

    const accounts = await User.find().select(
      "+emailHash +phoneHash +namePrefixes +cityPrefixes",
    ).lean();

    const rows = [];

    for (const account of accounts) {
      rows.push({
        _id: `account-${account._id}`,
        data: account,
      });

      for (const record of account.records || []) {
        rows.push({
          _id: `record-${account._id}-${record._id}`,
          data: record,
        });
      }
    }

    const matchesFilters = ({ data }) =>
      filters.every(({ field, hash }) => {
        if (field === "name" || field === "city") {
          return data[`${field}Prefixes`]?.includes(hash);
        }

        return data[`${field}Hash`] === hash;
      });

    const matchingRows = rows
      .filter(matchesFilters)
      .map(({ _id, data }) => ({
        _id,
        name: decryptData(data.name),
        email: decryptData(data.email),
        phone: decryptData(data.phone),
        city: decryptData(data.city),
      }));

    matchingRows.sort((left, right) => {
      for (const { colId, sort } of sortModel) {
        const comparison = String(left[colId] ?? "").localeCompare(
          String(right[colId] ?? ""),
          undefined,
          { sensitivity: "base" },
        );

        if (comparison !== 0) {
          return sort === "asc" ? comparison : -comparison;
        }
      }

      return left._id.localeCompare(right._id);
    });

    const users = matchingRows.slice(startRow, endRow);

    return res.status(200).json({
      total: matchingRows.length,
      users,
    });
  } catch (error) {
    console.error("Search error:", error);

    return res.status(500).json({
      message: "Search failed",
    });
  }
};
