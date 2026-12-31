import {
  createCipheriv,
  hkdfSync,
  randomBytes,
} from "node:crypto";

const KEY_INFO = Buffer.from("ciphervault/api-response/v1", "utf8");
const ALGORITHM = "ECDH-P256-HKDF-SHA256/AES-256-GCM";

export function encryptApiResponse(sharedSecret, payload) {
  if (!Buffer.isBuffer(sharedSecret) || sharedSecret.length !== 32) {
    throw new Error("A valid ECDH shared secret is required");
  }

  const salt = randomBytes(32);
  const encryptionKey = Buffer.from(
    hkdfSync("sha256", sharedSecret, salt, KEY_INFO, 32)
  );
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);

  cipher.setAAD(KEY_INFO);

  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);

  return {
    algorithm: ALGORITHM,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}
