import crypto from "crypto";
import "dotenv/config";

const AES_KEY = Buffer.from(process.env.AES_KEY || "", "base64");
const HMAC_KEY = Buffer.from(process.env.HMAC_KEY || "", "base64");

if (AES_KEY.length !== 32) {
  throw new Error("AES_KEY must be exactly 32 bytes");
}

if (HMAC_KEY.length !== 32) {
  throw new Error("HMAC_KEY must be exactly 32 bytes");
}

// Normalize values consistently
export function normalizeValue(value) {
  return String(value)
    .normalize("NFKC")
    .trim()
    .toLowerCase();
}

// AES-256-GCM encryption
export function encryptData(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv(
    "aes-256-gcm",
    AES_KEY,
    iv
  );

  const encrypted = Buffer.concat([
    cipher.update(String(value), "utf8"),
    cipher.final(),
  ]);

  return {
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

// AES-256-GCM decryption
export function decryptData(data) {
  if (!data) return null;

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    AES_KEY,
    Buffer.from(data.iv, "base64")
  );

  decipher.setAuthTag(
    Buffer.from(data.authTag, "base64")
  );

  const decrypted = Buffer.concat([
    decipher.update(
      Buffer.from(data.ciphertext, "base64")
    ),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

// HMAC exact lookup hash
export function generateLookupHash(field, value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const normalized = normalizeValue(value);

  return crypto
    .createHmac("sha256", HMAC_KEY)
    .update(`${field}:${normalized}`)
    .digest("hex");
}

// HMAC prefix hashes starting from first character
export function generatePrefixHashes(field, value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return [];
  }

  const normalized = normalizeValue(value);
  const characters = Array.from(normalized);

  const hashes = [];

  for (let i = 1; i <= characters.length; i++) {
    const prefix = characters.slice(0, i).join("");

    const hash = crypto
      .createHmac("sha256", HMAC_KEY)
      .update(`${field}:${prefix}`)
      .digest("hex");

    hashes.push(hash);
  }

  return hashes;
}