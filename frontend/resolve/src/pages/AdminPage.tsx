import { useCallback, useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import { BrandMark } from '../components/BrandMark'
import { TicketDetailsModal } from '../components/TicketDetailsModal'
import {
  logoutAdmin,
  refreshAdminSession,
  verifyAdminSession,
  type AdminProfile,
} from '../lib/auth'
import {
  API_BASE_URL,
  STATUS_META,
  formatTicketDate,
  type EmployeeItem,
  type TicketItem,
  type TicketStatus,
} from '../lib/tickets'

interface AdminPageProps {
  onRedirectLogin: () => void
}

interface TicketsResponse {
  success: boolean
  message: string
  tickets?: TicketItem[]
}

interface EmployeesResponse {
  success: boolean
  message: string
  employees?: EmployeeItem[]
}

interface TicketResponse {
  success: boolean
  message: string
  ticket?: TicketItem
}

type StatusFilter = 'all' | 'pending' | 'assigned'
type SocketState = 'connecting' | 'connected' | 'offline'
type AdminTab = 'home' | 'report'

function toLocalDateKey(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function AdminPage({ onRedirectLogin }: AdminPageProps) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null)
  const [verifying, setVerifying] = useState(true)
  const [tickets, setTickets] = useState<TicketItem[]>([])
  const [employees, setEmployees] = useState<EmployeeItem[]>([])
  const [loadingTickets, setLoadingTickets] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<AdminTab>('home')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dateFilter, setDateFilter] = useState('')
  const [socketState, setSocketState] = useState<SocketState>('connecting')

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const fetchActiveTickets = useCallback(async () => {
    setLoadingTickets(true)
    setLoadError(null)
    try {
      let res = await fetch(`${API_BASE_URL}/tickets`, {
        credentials: 'include',
      })
      if (res.status === 401) {
        const refreshed = await refreshAdminSession()
        if (!refreshed) {
          onRedirectLogin()
          return
        }
        res = await fetch(`${API_BASE_URL}/tickets`, {
          credentials: 'include',
        })
      }
      if (res.status === 401 || res.status === 403) {
        onRedirectLogin()
        return
      }
      const data = (await res.json().catch(() => null)) as TicketsResponse | null
      if (!res.ok || !data?.success) {
        setLoadError(data?.message ?? 'Unable to load active tickets')
        return
      }
      setTickets(data.tickets ?? [])
    } catch {
      setLoadError('Could not reach the help desk server')
    } finally {
      setLoadingTickets(false)
    }
  }, [onRedirectLogin])

  const fetchEmployees = useCallback(async () => {
    try {
      let res = await fetch(`${API_BASE_URL}/employees`, {
        credentials: 'include',
      })
      if (res.status === 401) {
        const refreshed = await refreshAdminSession()
        if (!refreshed) {
          onRedirectLogin()
          return
        }
        res = await fetch(`${API_BASE_URL}/employees`, {
          credentials: 'include',
        })
      }
      if (!res.ok) return
      const data = (await res.json().catch(() => null)) as EmployeesResponse | null
      if (data?.success && data.employees) {
        setEmployees(data.employees)
      }
    } catch {
      // Keep manual input usable if employee list fails to load.
    }
  }, [onRedirectLogin])

  // Verify cookies on every visit before showing dashboard or opening socket.
  useEffect(() => {
    let active = true
    verifyAdminSession().then((profile) => {
      if (!active) return
      if (!profile) {
        onRedirectLogin()
        return
      }
      setAdmin(profile)
      setVerifying(false)
      void fetchActiveTickets()
      void fetchEmployees()
    })
    return () => {
      active = false
    }
  }, [fetchActiveTickets, fetchEmployees, onRedirectLogin])

  // Join Socket.IO "admin" room once verified (server verifies cookie & auto-joins).
  useEffect(() => {
    if (!admin) return

    const socket = io(API_BASE_URL, {
      withCredentials: true,
    })

    socket.on('connect', () => setSocketState('connected'))
    socket.on('disconnect', () => setSocketState('offline'))
    socket.on('connect_error', () => setSocketState('offline'))

    socket.on('ticket:created', (created: TicketItem) => {
      if (created.status !== 'pending' && created.status !== 'assigned') return
      setTickets((prev) => {
        if (prev.some((t) => t.id === created.id)) return prev
        return [created, ...prev]
      })
    })

    socket.on('ticket:updated', (updated: TicketItem) => {
      setTickets((prev) => {
        if (updated.status === 'resolved') {
          return prev.filter((t) => t.id !== updated.id)
        }
        const exists = prev.some((t) => t.id === updated.id)
        if (!exists) return [updated, ...prev]
        return prev.map((t) => (t.id === updated.id ? updated : t))
      })
      if (updated.status === 'resolved') {
        setSelectedTicketId((prev) => (prev === updated.id ? null : prev))
      }
    })

    return () => {
      socket.disconnect()
    }
  }, [admin])

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      if (statusFilter !== 'all' && ticket.status !== statusFilter) {
        return false
      }
      if (dateFilter && toLocalDateKey(ticket.createdAt) !== dateFilter) {
        return false
      }
      return true
    })
  }, [tickets, statusFilter, dateFilter])

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId]
  )

  const pendingCount = tickets.filter((t) => t.status === 'pending').length
  const assignedCount = tickets.filter((t) => t.status === 'assigned').length

  const handleUpdateTicket = async (payload: {
    id: string
    assignedTo?: string | null
    status?: TicketStatus
  }) => {
    setIsSaving(true)
    setSaveError(null)
    try {
      let res = await fetch(`${API_BASE_URL}/create-ticket`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (res.status === 401) {
        const refreshed = await refreshAdminSession()
        if (!refreshed) {
          onRedirectLogin()
          return
        }
        res = await fetch(`${API_BASE_URL}/create-ticket`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }
      const data = (await res.json().catch(() => null)) as TicketResponse | null
      if (!res.ok || !data?.success || !data.ticket) {
        setSaveError(data?.message ?? 'Could not update ticket')
        return
      }
      const updated = data.ticket
      setTickets((prev) => {
        if (updated.status === 'resolved') {
          return prev.filter((t) => t.id !== updated.id)
        }
        return prev.map((t) => (t.id === updated.id ? updated : t))
      })
      if (updated.status === 'resolved') {
        setSelectedTicketId(null)
      }
    } catch {
      setSaveError('Could not reach the server to save changes')
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = async () => {
    await logoutAdmin()
    onRedirectLogin()
  }

  if (verifying) {
    return (
      <main className="hero-blueprint-bg min-h-svh flex items-center justify-center bg-canvas px-6">
        <p className="font-mono text-sm text-ink-muted">
          Verifying admin session…
        </p>
      </main>
    )
  }

  const socketLabel =
    socketState === 'connected'
      ? 'Live updates on'
      : socketState === 'connecting'
        ? 'Connecting live…'
        : 'Live updates offline'

  const socketDot =
    socketState === 'connected'
      ? 'bg-accent'
      : socketState === 'connecting'
        ? 'bg-[#b57400]'
        : 'bg-danger'

  return (
    <div className="min-h-svh bg-canvas flex flex-col md:flex-row">
      {/* Sidebar matching wireframe: Home & Report */}
      <aside className="w-full md:w-60 md:min-h-svh shrink-0 bg-surface border-b md:border-b-0 md:border-r border-hairline p-5 flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2.5 text-[0.95rem] font-medium text-ink">
            <BrandMark />
            <span>Resolve Admin</span>
          </div>

          <nav aria-label="Admin navigation" className="flex md:flex-col gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`min-h-10 px-3 rounded-lg border-0 text-start text-sm font-medium cursor-pointer transition-colors duration-150 ${
                activeTab === 'home'
                  ? 'bg-accent-soft text-accent'
                  : 'bg-transparent text-ink-secondary hover:bg-canvas hover:text-ink'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`min-h-10 px-3 rounded-lg border-0 text-start text-sm font-medium cursor-pointer transition-colors duration-150 ${
                activeTab === 'report'
                  ? 'bg-accent-soft text-accent'
                  : 'bg-transparent text-ink-secondary hover:bg-canvas hover:text-ink'
              }`}
            >
              Report
            </button>
          </nav>
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-hairline">
          <div className="inline-flex items-center gap-2 text-xs text-ink-muted">
            <span aria-hidden="true" className={`w-2 h-2 rounded-full ${socketDot}`} />
            <span>{socketLabel}</span>
          </div>
          {admin && (
            <p className="font-mono text-xs text-ink-secondary truncate">
              {admin.email}
            </p>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-9 px-3 rounded-lg border border-hairline-strong bg-surface-tint text-sm font-medium text-ink-secondary cursor-pointer text-start transition-colors duration-150 hover:border-ink hover:text-ink"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main admin workspace */}
      <main className="flex-1 px-6 sm:px-8 lg:px-10 py-8 max-w-[1180px] w-full flex flex-col gap-6">
        {activeTab === 'report' ? (
          <section className="flex flex-col gap-5">
            <div>
              <h1 className="text-2xl font-medium tracking-[-0.02em] text-ink">
                Reports
              </h1>
              <p className="text-sm text-ink-muted mt-1">
                Live counts for active tickets. Resolved ticket reports endpoint
                is coming next.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-surface border border-hairline rounded-xl p-5 flex flex-col gap-1">
                <span className="text-xs text-ink-muted">Total incomplete</span>
                <span className="font-mono text-2xl font-medium text-ink tabular-nums">
                  {tickets.length}
                </span>
              </div>
              <div className="bg-surface border border-hairline rounded-xl p-5 flex flex-col gap-1">
                <span className="text-xs text-ink-muted">Pending</span>
                <span className="font-mono text-2xl font-medium text-[#7a4e00] tabular-nums">
                  {pendingCount}
                </span>
              </div>
              <div className="bg-surface border border-hairline rounded-xl p-5 flex flex-col gap-1">
                <span className="text-xs text-ink-muted">Assigned</span>
                <span className="font-mono text-2xl font-medium text-accent tabular-nums">
                  {assignedCount}
                </span>
              </div>
            </div>
          </section>
        ) : (
          <>
            <header className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-medium tracking-[-0.02em] text-ink">
                  Active tickets
                </h1>
                <p className="text-sm text-ink-muted mt-1">
                  Pending and assigned tickets update in real time.
                </p>
              </div>
              <p className="font-mono text-xs text-ink-muted tabular-nums">
                {pendingCount} pending · {assignedCount} assigned
              </p>
            </header>

            {/* Filters: status & date */}
            <div className="bg-surface border border-hairline rounded-xl p-4 flex flex-wrap items-end gap-4">
              <fieldset className="flex flex-col gap-1.5 border-0 p-0 m-0">
                <legend className="text-xs text-ink-muted mb-1.5">Status</legend>
                <div className="inline-flex rounded-lg border border-hairline overflow-hidden bg-surface-tint">
                  {(
                    [
                      ['all', 'All'],
                      ['pending', 'Pending'],
                      ['assigned', 'Assigned'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={statusFilter === value}
                      onClick={() => setStatusFilter(value)}
                      className={`min-h-9 px-3.5 text-sm font-medium border-0 cursor-pointer transition-colors duration-150 ${
                        statusFilter === value
                          ? 'bg-accent text-white'
                          : 'bg-transparent text-ink-secondary hover:bg-canvas-alt hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-date-filter"
                  className="text-xs text-ink-muted"
                >
                  Created date
                </label>
                <input
                  id="admin-date-filter"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="min-h-9 px-3 rounded-lg border border-border-input bg-surface text-sm"
                />
              </div>

              {(statusFilter !== 'all' || dateFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all')
                    setDateFilter('')
                  }}
                  className="min-h-9 px-3 rounded-lg border border-hairline-strong bg-transparent text-sm text-ink-secondary cursor-pointer hover:text-ink hover:bg-canvas-alt"
                >
                  Clear filters
                </button>
              )}

              <button
                type="button"
                onClick={() => void fetchActiveTickets()}
                className="ms-auto min-h-9 px-3.5 rounded-lg border border-hairline-strong bg-surface-tint text-sm font-medium text-ink-secondary cursor-pointer hover:border-accent hover:text-accent"
              >
                Refresh
              </button>
            </div>

            {loadError && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-danger-bg border border-danger-border text-danger text-sm"
              >
                {loadError}
              </div>
            )}

            {loadingTickets ? (
              <div className="flex flex-col gap-3" aria-label="Loading tickets">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-surface border border-hairline rounded-xl p-5 flex flex-col gap-2.5"
                  >
                    <div className="h-4 w-36 rounded bg-canvas-alt" />
                    <div className="h-3.5 w-full max-w-[520px] rounded bg-canvas-alt" />
                  </div>
                ))}
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="bg-surface border border-hairline rounded-xl p-10 text-center flex flex-col gap-1.5">
                <h2 className="text-base font-medium text-ink">
                  No matching tickets
                </h2>
                <p className="text-sm text-ink-muted">
                  {tickets.length === 0
                    ? 'New pending tickets will appear here automatically.'
                    : 'Try clearing the current date or status filter.'}
                </p>
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {filteredTickets.map((ticket) => {
                  const statusMeta = STATUS_META[ticket.status]
                  return (
                    <li key={ticket.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSaveError(null)
                          setSelectedTicketId(ticket.id)
                        }}
                        className="w-full text-start bg-surface border border-hairline rounded-xl p-5 shadow-[0_2px_8px_-4px_rgb(21_24_28/0.08)] cursor-pointer flex flex-col gap-2.5 transition-[border-color,background-color] duration-150 hover:border-accent"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium ${statusMeta.badgeClass}`}
                            >
                              <span
                                aria-hidden="true"
                                className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                              />
                              {statusMeta.label}
                            </span>
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              #{ticket.id.slice(-8)}
                            </span>
                            <span className="text-sm font-medium text-ink">
                              {ticket.name}
                            </span>
                            <span className="font-mono text-xs text-ink-muted">
                              {ticket.email}
                            </span>
                          </div>
                          <span className="font-mono text-xs text-ink-muted tabular-nums">
                            {formatTicketDate(ticket.createdAt)}
                          </span>
                        </div>

                        <p className="text-[0.95rem] leading-relaxed text-ink-secondary line-clamp-2">
                          {ticket.problemDescription}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pt-0.5">
                          <span>
                            Assigned to:{' '}
                            <span className="font-medium text-ink-secondary">
                              {ticket.assignedTo ?? 'Unassigned'}
                            </span>
                          </span>
                          <span className="font-medium text-accent">
                            Open details
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </main>

      {selectedTicket && (
        <TicketDetailsModal
          key={`${selectedTicket.id}-${selectedTicket.assignedTo ?? ''}`}
          ticket={selectedTicket}
          employees={employees}
          isSaving={isSaving}
          error={saveError}
          onClose={() => {
            setSelectedTicketId(null)
            setSaveError(null)
          }}
          onUpdate={handleUpdateTicket}
        />
      )}
    </div>
  )
}
