import { useState } from 'react'
import { ArrowUpRight, Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../utils/apiClient'
import { loginUser, registerAccount } from '../utils/auth'

const EMPTY_ACCOUNT = {
  name: '',
  email: '',
  phone: '',
  city: '',
  password: '',
}

function Login({ mode, onModeChange, onAuthenticated, initialError }) {
  const [account, setAccount] = useState(EMPTY_ACCOUNT)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [hasInteracted, setHasInteracted] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const visibleError = errorMessage || (hasInteracted ? '' : initialError)

  function updateAccount(event) {
    setAccount((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  function switchMode(nextMode) {
    setHasInteracted(true)
    setErrorMessage('')
    setNotice('')
    setIsPasswordVisible(false)
    onModeChange(nextMode)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setHasInteracted(true)
    setErrorMessage('')
    setNotice('')
    setIsSubmitting(true)

    let accountCreated = false

    try {
      if (mode === 'signup') {
        if (account.password.length < 8) {
          setErrorMessage('Password must contain at least 8 characters.')
          return
        }

        if (new TextEncoder().encode(account.password).length > 72) {
          setErrorMessage('Password must be no more than 72 bytes.')
          return
        }

        await registerAccount(account)
        accountCreated = true
      }

      const response = await loginUser({
        email: account.email,
        password: account.password,
      })

      onAuthenticated(response.user)
    } catch (error) {
      if (accountCreated) {
        switchMode('login')
        setNotice('Your account was created. Sign in with your email and password.')
      } else {
        setErrorMessage(getApiErrorMessage(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const isSignup = mode === 'signup'

  return (
    <main className="app-shell auth-shell">
      <header className="topbar">
        <Link className="brand" to="/" aria-label="Vault home">
          <span className="brand-mark"><Fingerprint size={19} strokeWidth={1.8} /></span>
          <span>cipher<span className="brand-light">vault</span></span>
        </Link>
        <div className="topbar-status"><span className="status-dot" /> AES-256 encrypted</div>
      </header>

      <section className="auth-layout">
        <div className="auth-intro">
          <div className="eyebrow"><span className="eyebrow-line" /> PRIVATE DATA, BY DESIGN</div>
          <h1>{isSignup ? <>Create your<br /><span>secure vault.</span></> : <>Your data.<br /><span>Your control.</span></>}</h1>
          <p>
            {isSignup
              ? 'Create an account to keep your encrypted records private and easy to find.'
              : 'Sign in to access your encrypted records. Your information stays protected at rest.'}
          </p>
          <div className="auth-security-note"><ShieldCheck size={16} /> Encrypted fields. Private sessions.</div>
        </div>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-card-icon"><LockKeyhole size={19} /></div>
          <div className="auth-card-heading">
            <div className="eyebrow"><span className="eyebrow-line" /> {isSignup ? 'NEW ACCOUNT' : 'WELCOME BACK'}</div>
            <h2 id="auth-title">{isSignup ? 'Sign up' : 'Log in'}</h2>
            <p>{isSignup ? 'Your account details are encrypted before storage.' : 'Enter your credentials to unlock your vault.'}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <>
                <label className="field-label">Full name
                  <input name="name" value={account.name} onChange={updateAccount} placeholder="e.g. Alex Morgan" autoComplete="name" required />
                </label>
                <label className="field-label">Phone number
                  <input name="phone" type="tel" value={account.phone} onChange={updateAccount} placeholder="+1 (555) 000-0000" autoComplete="tel" required />
                </label>
                <label className="field-label">City
                  <input name="city" value={account.city} onChange={updateAccount} placeholder="e.g. Portland" autoComplete="address-level2" required />
                </label>
              </>
            )}
            <label className="field-label">Email address
              <input name="email" type="email" value={account.email} onChange={updateAccount} placeholder="alex@example.com" autoComplete="email" required />
            </label>
            <div className="field-label">
              <label htmlFor="auth-password">Password</label>
              <div className="password-input-wrap">
                <input
                  id="auth-password"
                  name="password"
                  type={isPasswordVisible ? 'text' : 'password'}
                  value={account.password}
                  onChange={updateAccount}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  minLength={isSignup ? 8 : undefined}
                  maxLength={72}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
                  aria-pressed={isPasswordVisible}
                  title={isPasswordVisible ? 'Hide password' : 'Show password'}
                >
                  {isPasswordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? (isSignup ? 'Creating account…' : 'Signing in…') : (isSignup ? 'Create account' : 'Log in securely')}
              <ArrowUpRight size={17} />
            </button>
          </form>

          {visibleError && (
            <div className="feedback-message error" role="alert">
              <span className="feedback-mark">!</span>
              {visibleError}
            </div>
          )}
          {notice && (
            <div className="feedback-message success" role="status">
              <ShieldCheck size={17} />
              {notice}
            </div>
          )}

          <div className="auth-switch">
            {isSignup ? 'Already have an account?' : 'New to CipherVault?'}
            <button type="button" onClick={() => switchMode(isSignup ? 'login' : 'signup')}>
              {isSignup ? 'Log in' : 'Sign up'}
            </button>
          </div>
          <div className="auth-switch">
            Just exploring?
            <Link className="auth-switch-link" to="/demo">View sample database</Link>
          </div>
        </section>
      </section>

      <footer className="page-footer">
        <span>cipher<span className="brand-light">vault</span></span>
        <span>Built for privacy. Secured at rest.</span>
      </footer>
    </main>
  )
}

export default Login
