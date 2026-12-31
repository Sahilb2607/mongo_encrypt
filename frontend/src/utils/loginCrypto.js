const KEY_INFO = new TextEncoder().encode('ciphervault/api-response/v1')
const ALGORITHM = 'ECDH-P256-HKDF-SHA256/AES-256-GCM'

export function encodeBase64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

export function decodeBase64(value) {
  const binary = atob(value)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export async function createEcdhKeyPair() {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure browser cryptography is unavailable. Use HTTPS or localhost.')
  }

  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    false,
    ['deriveBits']
  )

  return {
    privateKey: keyPair.privateKey,
    publicKey: encodeBase64(await crypto.subtle.exportKey('raw', keyPair.publicKey)),
  }
}

export async function decryptApiResponse(
  encryptedResponse,
  privateKey,
  serverPublicKeyBase64
) {
  if (
    encryptedResponse?.algorithm !== ALGORITHM ||
    !encryptedResponse.salt ||
    !encryptedResponse.iv ||
    !encryptedResponse.ciphertext ||
    !encryptedResponse.authTag ||
    typeof serverPublicKeyBase64 !== 'string'
  ) {
    throw new Error('The server returned an invalid encrypted response.')
  }

  const serverPublicKey = await crypto.subtle.importKey(
    'raw',
    decodeBase64(serverPublicKeyBase64),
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
    privateKey,
    256
  )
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
      salt: decodeBase64(encryptedResponse.salt),
      info: KEY_INFO,
    },
    hkdfKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['decrypt']
  )
  const ciphertext = decodeBase64(encryptedResponse.ciphertext)
  const authTag = decodeBase64(encryptedResponse.authTag)
  const ciphertextWithTag = new Uint8Array(ciphertext.length + authTag.length)

  ciphertextWithTag.set(ciphertext)
  ciphertextWithTag.set(authTag, ciphertext.length)

  const plaintext = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: decodeBase64(encryptedResponse.iv),
      additionalData: KEY_INFO,
      tagLength: 128,
    },
    encryptionKey,
    ciphertextWithTag
  )

  return JSON.parse(new TextDecoder().decode(plaintext))
}
