import { useRef, useState } from 'react'
import { API_BASE_URL, EMAIL_PATTERN, type TicketStatus } from '../lib/tickets'

type FieldName = 'name' | 'email' | 'problemDescription'
type FieldValues = Record<FieldName, string>
type FieldErrors = Partial<Record<FieldName, string>>

interface CreatedTicket {
  id: string
  status: TicketStatus
}

interface CreateTicketResponse {
  success: boolean
  message: string
  ticket?: CreatedTicket
}

function validateField(name: FieldName, rawValue: string): string | undefined {
  const value = rawValue.trim()
  if (name === 'name') {
    if (!value) return 'Please enter your full name'
    if (value.length > 120) return 'Name must be 120 characters or fewer'
  }
  if (name === 'email') {
    if (!value) return 'Please enter your email address'
    if (!EMAIL_PATTERN.test(value)) {
      return 'Enter an email address like you@example.com'
    }
    if (value.length > 254) return 'Email must be 254 characters or fewer'
  }
  if (name === 'problemDescription') {
    if (!value) return 'Please describe the issue you are facing'
    if (value.length > 2000) {
      return 'Problem description must be 2,000 characters or fewer'
    }
  }
  return undefined
}

function validateAll(values: FieldValues): FieldErrors {
  const errors: FieldErrors = {}
  for (const key of ['name', 'email', 'problemDescription'] as const) {
    const err = validateField(key, values[key])
    if (err) errors[key] = err
  }
  return errors
}

function ErrorIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </svg>
  )
}

function inputClasses(hasError: boolean) {
  return `w-full min-h-12 px-3.5 py-3 rounded-lg border text-[max(1rem,1em)] leading-snug placeholder:text-[#7c828a] transition-[border-color,background-color] duration-150 ease-out ${
    hasError
      ? 'border-danger bg-danger-bg'
      : 'border-border-input bg-surface hover:border-ink-secondary'
  }`
}

export function RaiseTicketForm() {
  const [values, setValues] = useState<FieldValues>({
    name: '',
    email: '',
    problemDescription: '',
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [createdTicket, setCreatedTicket] = useState<CreatedTicket | null>(null)
  const [copiedId, setCopiedId] = useState(false)

  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const descRef = useRef<HTMLTextAreaElement>(null)

  const handleChange = (name: FieldName, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }))
    setSubmitError(null)
    if (createdTicket) {
      setCreatedTicket(null)
      setCopiedId(false)
    }

    if (errors[name]) {
      const nextErr = validateField(name, value)
      setErrors((prev) => {
        if (nextErr) return prev
        const copy = { ...prev }
        delete copy[name]
        return copy
      })
    }
  }

  const handleBlur = (name: FieldName) => {
    if (!values[name].length && !touched[name]) return
    setTouched((prev) => ({ ...prev, [name]: true }))
    const err = validateField(name, values[name])
    setErrors((prev) => {
      if (err) return { ...prev, [name]: err }
      const copy = { ...prev }
      delete copy[name]
      return copy
    })
  }

  const focusFirstInvalid = (nextErrors: FieldErrors) => {
    if (nextErrors.name) {
      nameRef.current?.focus()
    } else if (nextErrors.email) {
      emailRef.current?.focus()
    } else if (nextErrors.problemDescription) {
      descRef.current?.focus()
    }
  }

  const handleCopyId = async () => {
    if (!createdTicket) return
    try {
      await navigator.clipboard.writeText(createdTicket.id)
      setCopiedId(true)
      window.setTimeout(() => setCopiedId(false), 1800)
    } catch {
      setCopiedId(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    setCreatedTicket(null)
    setCopiedId(false)

    const nextErrors = validateAll(values)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setTouched({ name: true, email: true, problemDescription: true })
      focusFirstInvalid(nextErrors)
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/create-ticket`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          problemDescription: values.problemDescription.trim(),
        }),
      })

      const data = (await response.json().catch(() => null)) as CreateTicketResponse | null

      if (!response.ok || !data?.success) {
        setSubmitError(
          data?.message ?? 'Unable to submit your ticket right now. Please try again.'
        )
        return
      }

      if (data.ticket) {
        setCreatedTicket(data.ticket)
      }
      setValues({ name: '', email: '', problemDescription: '' })
      setErrors({})
      setTouched({})
    } catch {
      setSubmitError(
        'Could not reach the help desk server. Check your connection and try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative w-full bg-surface border border-hairline rounded-2xl p-6 sm:p-9 shadow-soft">
      {/* Top engineering accent stripe */}
      <span
        aria-hidden="true"
        className="absolute top-0 left-7 right-7 h-0.5 rounded-b-sm bg-accent"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-5 mb-6 border-b border-hairline">
        <div>
          <h3
            id="raise-ticket-heading"
            className="text-[1.375rem] font-medium tracking-[-0.02em] text-ink mb-1"
          >
            Raise a ticket
          </h3>
          <p className="text-[0.9375rem] text-ink-muted">
            Log a hardware, line, or workstation issue
          </p>
        </div>
        <span className="self-start sm:self-auto font-mono text-xs text-ink-muted whitespace-nowrap px-2.5 py-1 rounded-md bg-surface-tint border border-hairline">
          Form RS-01
        </span>
      </div>

      <form
        className="flex flex-col gap-5"
        method="post"
        noValidate
        aria-labelledby="raise-ticket-heading"
        onSubmit={handleSubmit}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ticket-name" className="text-[0.9375rem] font-medium text-ink">
              Full name
              <span className="text-danger ms-1" aria-hidden="true">
                *
              </span>
            </label>
            <input
              ref={nameRef}
              id="ticket-name"
              name="name"
              type="text"
              required
              maxLength={120}
              autoComplete="name"
              enterKeyHint="next"
              placeholder="Rohan Kulkarni"
              value={values.name}
              aria-invalid={errors.name ? 'true' : 'false'}
              aria-describedby={errors.name ? 'ticket-name-error' : undefined}
              onChange={(e) => handleChange('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              className={inputClasses(Boolean(errors.name))}
            />
            {errors.name && (
              <p
                id="ticket-name-error"
                className="flex items-center gap-1.5 text-[0.84375rem] leading-snug text-danger"
              >
                <ErrorIcon />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ticket-email" className="text-[0.9375rem] font-medium text-ink">
              Email address
              <span className="text-danger ms-1" aria-hidden="true">
                *
              </span>
            </label>
            <input
              ref={emailRef}
              id="ticket-email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="you@example.com"
              value={values.email}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={
                errors.email
                  ? 'ticket-email-hint ticket-email-error'
                  : 'ticket-email-hint'
              }
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
              className={inputClasses(Boolean(errors.email))}
            />
            <span id="ticket-email-hint" className="text-[0.8125rem] text-ink-muted">
              Used to look up status in My Tickets
            </span>
            {errors.email && (
              <p
                id="ticket-email-error"
                className="flex items-center gap-1.5 text-[0.84375rem] leading-snug text-danger"
              >
                <ErrorIcon />
                <span>{errors.email}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label
              htmlFor="ticket-description"
              className="text-[0.9375rem] font-medium text-ink"
            >
              Problem description
              <span className="text-danger ms-1" aria-hidden="true">
                *
              </span>
            </label>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {values.problemDescription.length}/2000
            </span>
          </div>
          <span id="ticket-desc-hint" className="text-[0.8125rem] text-ink-muted">
            Mention the line, bench, or fixture number when relevant
          </span>
          <textarea
            ref={descRef}
            id="ticket-description"
            name="problemDescription"
            required
            maxLength={2000}
            enterKeyHint="done"
            placeholder="SMT Line 2 pick-and-place feeder sensor keeps halting on reel B."
            value={values.problemDescription}
            aria-invalid={errors.problemDescription ? 'true' : 'false'}
            aria-describedby={
              errors.problemDescription
                ? 'ticket-desc-hint ticket-desc-error'
                : 'ticket-desc-hint'
            }
            onChange={(e) => handleChange('problemDescription', e.target.value)}
            onBlur={() => handleBlur('problemDescription')}
            className={`${inputClasses(Boolean(errors.problemDescription))} min-h-32 resize-y`}
          />
          {errors.problemDescription && (
            <p
              id="ticket-desc-error"
              className="flex items-center gap-1.5 text-[0.84375rem] leading-snug text-danger"
            >
              <ErrorIcon />
              <span>{errors.problemDescription}</span>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 w-full min-h-12 px-5 py-3 rounded-lg border-0 bg-accent text-white text-[0.96875rem] font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-accent-hover active:scale-[0.985] disabled:opacity-70 disabled:cursor-wait"
        >
          <span>{isSubmitting ? 'Submitting ticket…' : 'Submit ticket'}</span>
          {!isSubmitting && (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          )}
        </button>
      </form>

      <div aria-live="polite" role="status">
        {submitError && (
          <div className="mt-5 p-4 rounded-lg flex items-start gap-2.5 bg-danger-bg border border-danger-border text-danger text-[0.9375rem] leading-normal">
            <ErrorIcon />
            <span>{submitError}</span>
          </div>
        )}
        {createdTicket && (
          <div className="mt-5 p-4 rounded-lg flex flex-col gap-3 bg-accent-soft border border-success-border text-ink text-[0.9375rem] leading-normal">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 font-semibold text-accent">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                Ticket logged
              </span>
              <span className="font-mono text-xs text-accent bg-surface border border-success-border px-2 py-0.5 rounded-md">
                {createdTicket.status}
              </span>
            </div>
            <p>Keep this reference ID to check progress under My Tickets.</p>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-md bg-surface border border-success-border">
              <span className="font-mono text-sm text-ink break-all">
                {createdTicket.id}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="min-h-8 px-3 rounded-md border border-hairline-strong bg-surface-tint text-[0.8125rem] font-medium text-ink-secondary cursor-pointer transition-[background-color,border-color,color] duration-150 ease-out hover:border-accent hover:text-accent hover:bg-accent-soft"
              >
                {copiedId ? 'Copied' : 'Copy ID'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
