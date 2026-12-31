import apiClient from './apiClient'
import { decryptApiResponse } from './loginCrypto'
import { encryptApiPayload } from './requestCrypto'

const ALGORITHM = 'ECDH-P256-HKDF-SHA256/AES-256-GCM'

export async function createEncryptedRequest(payload) {
  const { data: keyInfo } = await apiClient.get('/crypto/public-key')

  if (
    keyInfo?.algorithm !== ALGORITHM ||
    typeof keyInfo.requestId !== 'string' ||
    typeof keyInfo.publicKey !== 'string'
  ) {
    throw new Error('The server did not provide a valid request encryption key.')
  }

  return encryptApiPayload(payload, keyInfo)
}

export async function postEncrypted(path, payload) {
  const encryptedRequest = await createEncryptedRequest(payload)
  const { data } = await apiClient.post(path, encryptedRequest.envelope)

  return decryptApiResponse(
    data,
    encryptedRequest.privateKey,
    encryptedRequest.serverPublicKey
  )
}
