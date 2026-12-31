import express from "express";
import { rateLimitByUser } from "../middleware/rateLimit.middleware.js";
import {
  createUser,
  createRecord,
  login,
  logout,
  getCurrentUser,
  searchUsers,
} from "../controllers/user.controllers.js";

import {
  authenticateUser,
} from "../middleware/auth.middleware.js";
import { decryptRequest } from "../middleware/decryptRequest.middleware.js";
import { encryptResponse } from "../middleware/encryptResponse.middleware.js";
import { createRequestCryptoKey } from "../utils/requestCrypto.js";

const router = express.Router();

router.get("/crypto/public-key", (_req, res) => {
  try {
    return res.status(200).json(createRequestCryptoKey());
  } catch (error) {
    if (error.code === "REQUEST_KEY_CAPACITY") {
      return res.status(503).json({
        message: "Encrypted requests are temporarily busy. Please try again.",
      });
    }

    console.error("Request key generation error:", error);

    return res.status(500).json({
      message: "Could not create an encrypted request key",
    });
  }
});

router.post("/register", decryptRequest, encryptResponse, createUser);
router.post("/login", decryptRequest, encryptResponse, login);


router.post(
  "/me",
  authenticateUser,
  rateLimitByUser,
  decryptRequest,
  encryptResponse,
  getCurrentUser
);

router.post(
  "/users/search",
  authenticateUser,
  rateLimitByUser,
  decryptRequest,
  encryptResponse,
  searchUsers
);

router.post(
  "/users",
  authenticateUser,
  rateLimitByUser,
  decryptRequest,
  encryptResponse,
  createRecord
);

router.post(
  "/logout",
  authenticateUser,
  rateLimitByUser,
  decryptRequest,
  encryptResponse,
  logout
);
export default router;