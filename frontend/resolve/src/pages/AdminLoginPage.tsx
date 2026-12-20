import { useEffect, useRef, useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import {
  ADMIN_EMAIL_DOMAIN,
  isAllowedAdminEmail,
  loginAdmin,
  verifyAdminSession,
} from '../lib/auth'
import { EMAIL_PATTERN } from '../lib/tickets'

interface AdminLoginPageProps {
  onSuccess: () => void
  onBackHome: () => void
}

export function AdminLoginPage({ onSuccess, onBackHome }: AdminLoginPageProps) {
  const [checkingSession, setCheckingSession] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    verifyAdminSession().then((admin) => {
      if (!active) return
      if (admin) {
        onSuccess()
      } else {
        setCheckingSession(false)
      }
    })
    return () => {
      active = false
    }
  }, [onSuccess])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Enter a valid administrator email address')
      emailRef.current?.focus()
      return
    }
    if (!isAllowedAdminEmail(trimmedEmail)) {
      setError(`Only ${ADMIN_EMAIL_DOMAIN} email addresses can sign in`)
      emailRef.current?.focus()
      return
    }
    if (!password) {
      setError('Enter your password')
      passwordRef.current?.focus()
      return
    }

    setIsSubmitting(true)
    const result = await loginAdmin(trimmedEmail, password)
    setIsSubmitting(false)

    if (!result.ok) {
      setError(result.message)
      return
    }
    onSuccess()
  }

  if (checkingSession) {
    return (
      <main className="hero-blueprint-bg min-h-svh flex items-center justify-center bg-canvas px-6">
        <p className="font-mono text-sm text-ink-muted">Checking session…</p>
      </main>
    )
  }

  return (
    <main className="hero-blueprint-bg min-h-svh flex flex-col items-center justify-center bg-canvas px-6 py-12">
      <div className="relative w-full max-w-[440px] bg-surface border border-hairline rounded-2xl p-7 sm:p-9 shadow-soft flex flex-col gap-6">
        <span
          aria-hidden="true"
          className="absolute top-0 left-7 right-7 h-0.5 rounded-b-sm bg-accent"
        />

        <div className="flex flex-col gap-3">
          <div className="inline-flex items-center gap-2.5 text-[0.9375rem] font-medium text-ink-secondary">
            <BrandMark />
            <span>Resolve</span>
            <span className="font-mono text-xs font-normal text-accent">
              Admin
            </span>
          </div>
          <div>
            <h1 className="text-[1.625rem] font-medium tracking-[-0.02em] text-ink">
              Administrator sign in
            </h1>
            <p className="text-sm text-ink-muted mt-1">
              Use your{' '}
              <span className="font-mono text-ink-secondary">
                {ADMIN_EMAIL_DOMAIN}
              </span>{' '}
              account to manage active tickets.
            </p>
          </div>
        </div>

        <form
          method="post"
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-email" className="text-sm font-medium text-ink">
              Email address
            </label>
            <input
              ref={emailRef}
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder={`admin${ADMIN_EMAIL_DOMAIN}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError(null)
              }}
              className="w-full min-h-12 px-3.5 rounded-lg border border-border-input bg-surface text-[max(1rem,1em)] placeholder:text-[#7c828a] hover:border-ink-secondary transition-colors duration-150"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-password"
              className="text-sm font-medium text-ink"
            >
              Password
            </label>
            <div className="relative">
              <input
                ref={passwordRef}
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                enterKeyHint="done"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError(null)
                }}
                className="w-full min-h-12 ps-3.5 pe-16 rounded-lg border border-border-input bg-surface text-[max(1rem,1em)] placeholder:text-[#7c828a] hover:border-ink-secondary transition-colors duration-150"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-8 px-2.5 rounded-md text-xs font-medium text-ink-secondary bg-transparent border-0 cursor-pointer hover:bg-canvas-alt hover:text-ink"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="p-3 rounded-lg bg-danger-bg border border-danger-border text-danger text-sm"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-12 px-5 rounded-lg border-0 bg-accent text-white text-[0.96875rem] font-medium cursor-pointer transition-[background-color,scale,opacity] duration-150 hover:bg-accent-hover active:scale-[0.985] disabled:opacity-70 disabled:cursor-wait"
          >
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault()
            onBackHome()
          }}
          className="self-start inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary no-underline hover:text-accent transition-colors duration-150"
        >
          <span aria-hidden="true">←</span> Back to help desk
        </a>
      </div>
    </main>
  )
}
