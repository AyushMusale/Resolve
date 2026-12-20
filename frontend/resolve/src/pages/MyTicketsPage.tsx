import { useRef, useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import {
  API_BASE_URL,
  EMAIL_PATTERN,
  STATUS_META,
  formatTicketDate,
  type TicketItem,
} from '../lib/tickets'

interface MyTicketsPageProps {
  onBackHome: () => void
  onRaiseTicket: () => void
}

interface MyTicketsResponse {
  success: boolean
  message: string
  tickets?: TicketItem[]
}

export function MyTicketsPage({ onBackHome, onRaiseTicket }: MyTicketsPageProps) {
  const [email, setEmail] = useState('')
  const [searchedEmail, setSearchedEmail] = useState<string | null>(null)
  const [tickets, setTickets] = useState<TicketItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = email.trim().toLowerCase()

    setFetchError(null)
    if (!trimmed) {
      setFieldError('Please enter your email address')
      inputRef.current?.focus()
      return
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setFieldError('Enter an email address like you@example.com')
      inputRef.current?.focus()
      return
    }

    setFieldError(null)
    setIsLoading(true)
    setSelectedId(null)

    try {
      const response = await fetch(
        `${API_BASE_URL}/mytickets?email=${encodeURIComponent(trimmed)}`
      )
      const data = (await response.json().catch(() => null)) as MyTicketsResponse | null

      if (!response.ok || !data?.success) {
        setTickets([])
        setSearchedEmail(trimmed)
        setFetchError(
          data?.message ?? 'Unable to load tickets right now. Please try again.'
        )
        return
      }

      setTickets(data.tickets ?? [])
      setSearchedEmail(trimmed)
    } catch {
      setTickets([])
      setSearchedEmail(trimmed)
      setFetchError(
        'Could not reach the help desk server. Check your connection and try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const pendingCount = tickets.filter((t) => t.status === 'pending').length
  const assignedCount = tickets.filter((t) => t.status === 'assigned').length
  const resolvedCount = tickets.filter((t) => t.status === 'resolved').length

  return (
    <main className="hero-blueprint-bg min-h-svh bg-canvas px-6 sm:px-12 lg:px-16 pt-20 pb-16">
      <div className="w-full max-w-[980px] mx-auto flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <div className="inline-flex items-center gap-2.5 text-[0.9375rem] font-medium text-ink-secondary">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault()
                onBackHome()
              }}
              className="inline-flex items-center gap-2.5 no-underline text-ink-secondary hover:text-ink transition-colors duration-150"
            >
              <BrandMark />
              <span>Resolve</span>
            </a>
            <span className="font-mono text-[0.8125rem] font-normal text-accent">
              My tickets · Read-only
            </span>
          </div>

          <h1 className="text-[clamp(1.9rem,3.6vw,2.65rem)] font-medium tracking-[-0.025em] leading-[1.1] text-ink">
            Track your support tickets
          </h1>
          <p className="text-base text-ink-secondary max-w-[56ch]">
            Enter the email address you used when raising a ticket to view its
            status and assigned engineer.
          </p>
        </header>

        {/* Search bar matching wireframe (email input + search button) */}
        <search>
          <form
            method="get"
            noValidate
            aria-label="Search tickets by email"
            onSubmit={handleSubmit}
            className="bg-surface border border-hairline rounded-2xl p-4 sm:p-5 shadow-soft flex flex-col gap-2"
          >
            <label
              htmlFor="mytickets-email"
              className="text-sm font-medium text-ink"
            >
              Email address
            </label>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                ref={inputRef}
                id="mytickets-email"
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                placeholder="Enter your email"
                value={email}
                aria-invalid={fieldError ? 'true' : 'false'}
                aria-describedby={fieldError ? 'mytickets-email-error' : undefined}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldError) setFieldError(null)
                  if (fetchError) setFetchError(null)
                }}
                className={`flex-1 min-h-12 px-4 rounded-lg border text-[max(1rem,1em)] placeholder:text-[#7c828a] transition-[border-color,background-color] duration-150 ease-out ${
                  fieldError
                    ? 'border-danger bg-danger-bg'
                    : 'border-border-input bg-surface hover:border-ink-secondary'
                }`}
              />

              <button
                type="submit"
                disabled={isLoading}
                className="min-h-12 px-6 rounded-lg border-0 bg-accent text-white text-[0.96875rem] font-medium inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-accent-hover active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <span>{isLoading ? 'Searching…' : 'Search'}</span>
              </button>
            </div>

            {fieldError && (
              <p
                id="mytickets-email-error"
                className="flex items-center gap-1.5 text-[0.84375rem] text-danger pt-0.5"
              >
                <svg
                  width="15"
                  height="15"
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
                <span>{fieldError}</span>
              </p>
            )}
          </form>
        </search>

        {/* Results container */}
        <section
          aria-live="polite"
          aria-label="Ticket results"
          className="flex flex-col gap-4"
        >
          {fetchError && (
            <div className="p-4 rounded-xl bg-danger-bg border border-danger-border text-danger text-[0.9375rem]">
              {fetchError}
            </div>
          )}

          {!isLoading && !fetchError && searchedEmail === null && (
            <div className="bg-surface border border-hairline rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-accent-soft text-accent inline-flex items-center justify-center">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              <h2 className="text-lg font-medium text-ink">
                Look up your requests
              </h2>
              <p className="text-sm text-ink-muted max-w-[42ch]">
                Tickets appear here in read-only mode so you can check whether a
                request is pending, assigned, or resolved.
              </p>
            </div>
          )}

          {isLoading && (
            <div className="flex flex-col gap-3" aria-label="Loading tickets">
              {[0, 1].map((item) => (
                <div
                  key={item}
                  className="bg-surface border border-hairline rounded-xl p-5 flex flex-col gap-3"
                >
                  <div className="h-4 w-40 rounded bg-canvas-alt" />
                  <div className="h-3.5 w-full max-w-[460px] rounded bg-canvas-alt" />
                  <div className="h-3 w-56 rounded bg-canvas-alt" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && !fetchError && searchedEmail !== null && tickets.length === 0 && (
            <div className="bg-surface border border-hairline rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center gap-4">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-lg font-medium text-ink">No tickets found</h2>
                <p className="text-sm text-ink-muted">
                  No requests have been raised with{' '}
                  <span className="font-mono text-ink-secondary">
                    {searchedEmail}
                  </span>{' '}
                  yet.
                </p>
              </div>
              <button
                type="button"
                onClick={onRaiseTicket}
                className="min-h-11 px-5 rounded-lg border-0 bg-accent text-white text-sm font-medium cursor-pointer transition-[background-color,scale] duration-150 ease-out hover:bg-accent-hover active:scale-[0.98]"
              >
                Raise a ticket
              </button>
            </div>
          )}

          {!isLoading && !fetchError && tickets.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <p className="text-sm text-ink-secondary">
                  Showing{' '}
                  <span className="font-mono font-medium text-ink tabular-nums">
                    {tickets.length}
                  </span>{' '}
                  {tickets.length === 1 ? 'ticket' : 'tickets'} for{' '}
                  <span className="font-mono text-ink">{searchedEmail}</span>
                </p>
                <p className="font-mono text-xs text-ink-muted tabular-nums">
                  {pendingCount} pending · {assignedCount} assigned ·{' '}
                  {resolvedCount} resolved
                </p>
              </div>

              <ul className="flex flex-col gap-3">
                {tickets.map((ticket) => {
                  const status = STATUS_META[ticket.status]
                  const isExpanded = selectedId === ticket.id
                  return (
                    <li
                      key={ticket.id}
                      className="bg-surface border border-hairline rounded-xl shadow-[0_2px_8px_-4px_rgb(21_24_28/0.08)] overflow-hidden transition-[border-color] duration-150 hover:border-hairline-strong"
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setSelectedId((prev) =>
                            prev === ticket.id ? null : ticket.id
                          )
                        }
                        className="w-full text-start p-5 bg-transparent border-0 cursor-pointer flex flex-col gap-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium ${status.badgeClass}`}
                            >
                              <span
                                aria-hidden="true"
                                className={`w-1.5 h-1.5 rounded-full ${status.dotClass}`}
                              />
                              {status.label}
                            </span>
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              #{ticket.id.slice(-8)}
                            </span>
                          </div>

                          <span className="font-mono text-xs text-ink-muted tabular-nums">
                            {formatTicketDate(ticket.createdAt)}
                          </span>
                        </div>

                        <p
                          className={`text-[0.96875rem] leading-relaxed text-ink ${
                            isExpanded ? '' : 'line-clamp-2'
                          }`}
                        >
                          {ticket.problemDescription}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm text-ink-muted">
                          <span>
                            Assigned to:{' '}
                            <span className="font-medium text-ink-secondary">
                              {ticket.assignedTo ?? 'Unassigned'}
                            </span>
                          </span>
                          <span className="text-xs font-medium text-accent">
                            {isExpanded ? 'Hide details' : 'View details'}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <dl className="px-5 pb-5 pt-4 border-t border-hairline bg-surface-tint grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                          <div className="flex flex-col gap-0.5">
                            <dt className="text-xs text-ink-muted">Ticket ID</dt>
                            <dd className="font-mono text-xs text-ink break-all">
                              {ticket.id}
                            </dd>
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <dt className="text-xs text-ink-muted">Submitted by</dt>
                            <dd className="text-ink">
                              {ticket.name} ({ticket.email})
                            </dd>
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <dt className="text-xs text-ink-muted">Created</dt>
                            <dd className="font-mono text-xs text-ink-secondary tabular-nums">
                              {formatTicketDate(ticket.createdAt)}
                            </dd>
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <dt className="text-xs text-ink-muted">
                              {ticket.completedAt ? 'Resolved at' : 'Last updated'}
                            </dt>
                            <dd className="font-mono text-xs text-ink-secondary tabular-nums">
                              {formatTicketDate(ticket.completedAt ?? ticket.updatedAt)}
                            </dd>
                          </div>
                        </dl>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
