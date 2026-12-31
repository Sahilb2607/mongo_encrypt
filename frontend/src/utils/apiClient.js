import axios from 'axios'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
const baseURL = import.meta.env.DEV ? '/api' : configuredApiUrl || '/api'

const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  withCredentials: true,
})

let sessionExpiredHandler = null

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestPath = error.config?.url?.split('?')[0] || ''
    const isCredentialRequest =
      requestPath.endsWith('/login') || requestPath.endsWith('/register')

    if (error.response?.status === 401 && !isCredentialRequest) {
      sessionExpiredHandler?.()
    }

    return Promise.reject(error)
  }
)

export function getApiErrorMessage(error) {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : 'An unexpected error occurred.'
  }

  if (error.code === 'ECONNABORTED') {
    return 'The request timed out. Please try again.'
  }

  if (!error.response) {
    return 'Cannot reach the API. Make sure the backend is running and connected to MongoDB.'
  }

  const message = error.response.data?.message

  if (typeof message === 'string') {
    return message
  }

  if (error.response.status >= 500) {
    return 'The server could not complete the request. Check the backend and database logs.'
  }

  return `Request failed with status ${error.response.status}.`
}

export default apiClient
