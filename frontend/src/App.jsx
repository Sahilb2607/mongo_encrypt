import { lazy, Suspense, useEffect, useState } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import Login from './pages/Login'
import Home from './pages/Home'
import {
  getApiErrorMessage,
  setSessionExpiredHandler,
} from './utils/apiClient'
import { getCurrentUser } from './utils/auth'
import './App.css'

const Demo = lazy(() => import('./pages/Demo'))

function AppRoutes() {
  const [user, setUser] = useState(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [authError, setAuthError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let isMounted = true

    getCurrentUser()
      .then((response) => {
        if (isMounted) {
          setUser(response.user)
        }
      })
      .catch((error) => {
        if (isMounted && error.response?.status !== 401) {
          setAuthError(getApiErrorMessage(error))
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsCheckingSession(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null))
    return () => {
      setSessionExpiredHandler(null)
    }
  }, [])

  useEffect(() => {
    if (isCheckingSession) {
      return
    }

    if (
      user &&
      (location.pathname === '/login' || location.pathname === '/signup')
    ) {
      navigate('/', { replace: true })
    } else if (
      !user &&
      location.pathname !== '/login' &&
      location.pathname !== '/signup'
    ) {
      navigate('/login', { replace: true })
    }
  }, [user, isCheckingSession, location.pathname, navigate])

  function handleModeChange(mode) {
    navigate(mode === 'signup' ? '/signup' : '/login')
  }

  function handleAuthenticatedUser(authenticatedUser) {
    setUser(authenticatedUser)
    setAuthError('')
  }

  function handleLogout() {
    setUser(null)
  }

  if (isCheckingSession) {
    return (
      <main className="app-shell auth-loading" role="status">
        Restoring your secure session…
      </main>
    )
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          user
            ? <Home onLogout={handleLogout} />
            : <Navigate to="/login" replace />
        }
      />
      <Route
        path="/login"
        element={
          user
            ? <Navigate to="/" replace />
            : (
              <Login
                mode="login"
                onModeChange={handleModeChange}
                onAuthenticated={handleAuthenticatedUser}
                initialError={authError}
              />
            )
        }
      />
      <Route
        path="/signup"
        element={
          user
            ? <Navigate to="/" replace />
            : (
              <Login
                mode="signup"
                onModeChange={handleModeChange}
                onAuthenticated={handleAuthenticatedUser}
                initialError={authError}
              />
            )
        }
      />
      <Route
        path="*"
        element={<Navigate to={user ? '/' : '/login'} replace />}
      />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/demo"
          element={
            <Suspense fallback={<main className="app-shell auth-loading" role="status">Loading sample data…</main>}>
              <Demo />
            </Suspense>
          }
        />
        <Route path="/*" element={<AppRoutes />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
