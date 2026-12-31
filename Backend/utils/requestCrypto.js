import {
  createDecipheriv,
  createECDH,
  hkdfSync,
  randomUUID,
} from "node:crypto";

const CURVE = "prime256v1";
const KEY_INFO = Buffer.from("ciphervault/api-request/v1", "utf8");
const ALGORITHM = "ECDH-P256-HKDF-SHA256/AES-256-GCM";
const BASE64_PATTERN =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const REQUEST_KEY_TTL_MS = 60 * 1000;
const MAX_PENDING_REQUEST_KEYS = 5000;
const pendingRequestKeys = new Map();

function removeExpiredRequestKeys(now = Date.now()) {
  for (const [requestId, keyEntry] of pendingRequestKeys) {
    if (keyEntry.expiresAt <= now) {
      pendingRequestKeys.delete(requestId);
    }
  }
}

function invalidEncryptedRequest() {
  const error = new Error("Invalid encrypted request");
  error.code = "INVALID_ENCRYPTED_REQUEST";
  return error;
}

function decodeBase64(value, expectedLength) {
  if (typeof value !== "string" || !BASE64_PATTERN.test(value)) {
    throw invalidEncryptedRequest();
  }

  const decoded = Buffer.from(value, "base64");

  if (
    decoded.toString("base64") !== value ||
    (expectedLength !== undefined && decoded.length !== expectedLength)
  ) {
    throw invalidEncryptedRequest();
  }

  return decoded;
}

export function createRequestCryptoKey() {
  removeExpiredRequestKeys();

  if (pendingRequestKeys.size >= MAX_PENDING_REQUEST_KEYS) {
    const error = new Error("Too many pending encrypted requests");
    error.code = "REQUEST_KEY_CAPACITY";
    throw error;
  }

  const serverKeyPair = createECDH(CURVE);
  serverKeyPair.generateKeys();
  const requestId = randomUUID();

  pendingRequestKeys.set(requestId, {
    serverKeyPair,
    expiresAt: Date.now() + REQUEST_KEY_TTL_MS,
  });

  return {
    algorithm: ALGORITHM,
    requestId,
    publicKey: serverKeyPair.getPublicKey().toString("base64"),
  };
}

export function decryptRequestPayload(envelope) {
  if (
    !envelope ||
    typeof envelope !== "object" ||
    envelope.algorithm !== ALGORITHM ||
    typeof envelope.requestId !== "string"
  ) {
    throw invalidEncryptedRequest();
  }

  removeExpiredRequestKeys();
  const keyEntry = pendingRequestKeys.get(envelope.requestId);
  pendingRequestKeys.delete(envelope.requestId);

  if (!keyEntry) {
    throw invalidEncryptedRequest();
  }

  const clientPublicKey = decodeBase64(envelope.clientPublicKey, 65);
  const salt = decodeBase64(envelope.salt, 32);
  const iv = decodeBase64(envelope.iv, 12);
  const ciphertext = decodeBase64(envelope.ciphertext);
  const authTag = decodeBase64(envelope.authTag, 16);

  if (clientPublicKey[0] !== 0x04 || ciphertext.length === 0) {
    throw invalidEncryptedRequest();
  }

  let sharedSecret;

  try {
    sharedSecret = keyEntry.serverKeyPair.computeSecret(clientPublicKey);
  } catch {
    throw invalidEncryptedRequest();
  }

  const encryptionKey = Buffer.from(
    hkdfSync("sha256", sharedSecret, salt, KEY_INFO, 32)
  );
  let payload;

  try {
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey, iv);
    decipher.setAAD(KEY_INFO);
    decipher.setAuthTag(authTag);

    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");

    payload = JSON.parse(plaintext);
  } catch {
    throw invalidEncryptedRequest();
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw invalidEncryptedRequest();
  }

  return {
    payload,
    sharedSecret,
  };
}
