import { encryptApiResponse } from "../utils/loginCrypto.js";

export const encryptResponse = (req, res, next) => {
  if (!Buffer.isBuffer(req.clientSharedSecret)) {
    return next(new Error("An encrypted request is required for this response"));
  }

  const sendJson = res.json.bind(res);

  res.json = (payload) => {
    if (res.statusCode < 200 || res.statusCode >= 300) {
      return sendJson(payload);
    }

    return sendJson(encryptApiResponse(req.clientSharedSecret, payload));
  };

  return next();
};
