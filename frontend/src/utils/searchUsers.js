import { postEncrypted } from './encryptedApi'

export async function searchUsers({ startRow, endRow, sortModel, filterModel }) {
  return postEncrypted('/users/search', {
    startRow,
    endRow,
    sortModel,
    filterModel,
  })
}
