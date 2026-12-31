import { postEncrypted } from './encryptedApi'

export async function registerAccount(account) {
  return postEncrypted('/register', account)
}

export async function createVaultRecord(record) {
  return postEncrypted('/users', record)
}

export async function loginUser(credentials) {
  const data = await postEncrypted('/login', credentials)

  return {
    message: data.message,
    user: data.user,
  }
}

export async function getCurrentUser() {
  return postEncrypted('/me', {})
}

export async function logoutUser() {
  return postEncrypted('/logout', {})
}
