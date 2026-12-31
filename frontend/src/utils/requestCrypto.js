import {
  createEcdhKeyPair,
  encodeBase64,
} from './loginCrypto.js'

const KEY_INFO = new TextEncoder().encode('ciphervault/api-request/v1')
const ALGORITHM = 'ECDH-P256-HKDF-SHA256/AES-256-GCM'

export async function encryptApiPayload(payload, keyInfo) {
  const keyPair = await createEcdhKeyPair()
  const serverPublicKey = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(atob(keyInfo.publicKey), (character) => character.charCodeAt(0)),
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    false,
    []
  )
  const sharedSecret = await crypto.subtle.deriveBits(
    {
      name: 'ECDH',
      public: serverPublicKey,
    },
    keyPair.privateKey,
    256
  )
  const salt = crypto.getRandomValues(new Uint8Array(32))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const hkdfKey = await crypto.subtle.importKey(
    'raw',
    sharedSecret,
    'HKDF',
    false,
    ['deriveKey']
  )
  const encryptionKey = await crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt,
      info: KEY_INFO,
    },
    hkdfKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt']
  )
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: KEY_INFO,
        tagLength: 128,
      },
      encryptionKey,
      new TextEncoder().encode(JSON.stringify(payload))
    )
  )
  const tagStart = encrypted.length - 16

  return {
    privateKey: keyPair.privateKey,
    serverPublicKey: keyInfo.publicKey,
    envelope: {
      algorithm: ALGORITHM,
      requestId: keyInfo.requestId,
      clientPublicKey: keyPair.publicKey,
      salt: encodeBase64(salt),
      iv: encodeBase64(iv),
      ciphertext: encodeBase64(encrypted.slice(0, tagStart)),
      authTag: encodeBase64(encrypted.slice(tagStart)),
    },
  }
}
