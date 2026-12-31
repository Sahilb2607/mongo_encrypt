import { decryptRequestPayload } from "../utils/requestCrypto.js";

export const decryptRequest = (req, res, next) => {
  let decryptedRequest;

  try {
    decryptedRequest = decryptRequestPayload(req.body);
  } catch (error) {
    if (error.code === "INVALID_ENCRYPTED_REQUEST") {
      return res.status(400).json({
        message: "Invalid or undecryptable request payload",
      });
    }

    console.error("Request decryption error:", error);

    return res.status(500).json({
      message: "Could not decrypt request payload",
    });
  }

  req.body = decryptedRequest.payload;
  req.clientSharedSecret = decryptedRequest.sharedSecret;

  return next();
};
