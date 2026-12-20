import { useCallback, useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import {
  ActiveTicketsSection,
  type StatusFilter,
} from '../components/ActiveTicketsSection'
import {
  AdminSidebar,
  type AdminTab,
  type SocketState,
} from '../components/AdminSidebar'
import { ReportsSection } from '../components/ReportsSection'
import { TicketDetailsModal } from '../components/TicketDetailsModal'
import {
  fetchActiveTicketsApi,
  fetchCompletedReportApi,
  fetchEmployeesApi,
  toLocalDateKey,
  updateTicketApi,
} from '../lib/adminApi'
import { logoutAdmin, verifyAdminSession, type AdminProfile } from '../lib/auth'
import {
  API_BASE_URL,
  type EmployeeItem,
  type TicketItem,
  type TicketStatus,
} from '../lib/tickets'

interface AdminPageProps {
  onRedirectLogin: () => void
}

export function AdminPage({ onRedirectLogin }: AdminPageProps) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null)
  const [verifying, setVerifying] = useState(true)
  const [tickets, setTickets] = useState<TicketItem[]>([])
  const [completedTickets, setCompletedTickets] = useState<TicketItem[]>([])
  const [monthlyCompletedCount, setMonthlyCompletedCount] = useState(0)
  const [employees, setEmployees] = useState<EmployeeItem[]>([])

  const [loadingTickets, setLoadingTickets] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loadingReport, setLoadingReport] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<AdminTab>('home')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dateFilter, setDateFilter] = useState('')
  const [socketState, setSocketState] = useState<SocketState>('connecting')

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const loadActiveTickets = useCallback(async () => {
    setLoadingTickets(true)
    setLoadError(null)
    const result = await fetchActiveTicketsApi()
    setLoadingTickets(false)
    if (result.status === 'unauthorized') {
      onRedirectLogin()
      return
    }
    if (result.status === 'error') {
      setLoadError(result.message)
      return
    }
    setTickets(result.data)
  }, [onRedirectLogin])

  const loadEmployees = useCallback(async () => {
    const result = await fetchEmployeesApi()
    if (result.status === 'unauthorized') {
      onRedirectLogin()
      return
    }
    if (result.status === 'ok') {
      setEmployees(result.data)
    }
  }, [onRedirectLogin])

  const loadCompletedReport = useCallback(async () => {
    setLoadingReport(true)
    setReportError(null)
    const result = await fetchCompletedReportApi()
    setLoadingReport(false)
    if (result.status === 'unauthorized') {
      onRedirectLogin()
      return
    }
    if (result.status === 'error') {
      setReportError(result.message)
      return
    }
    setMonthlyCompletedCount(result.data.count)
    setCompletedTickets(result.data.tickets)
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
      void loadActiveTickets()
      void loadCompletedReport()
      void loadEmployees()
    })
    return () => {
      active = false
    }
  }, [loadActiveTickets, loadCompletedReport, loadEmployees, onRedirectLogin])

  // Join Socket.IO "admin" room once verified (server verifies cookie & auto-joins).
  useEffect(() => {
    if (!admin) return

    const socket = io(API_BASE_URL, { withCredentials: true })
    socket.on('connect', () => setSocketState('connected'))
    socket.on('disconnect', () => setSocketState('offline'))
    socket.on('connect_error', () => setSocketState('offline'))

    socket.on('ticket:created', (created: TicketItem) => {
      if (created.status !== 'pending' && created.status !== 'assigned') return
      setTickets((prev) =>
        prev.some((t) => t.id === created.id) ? prev : [created, ...prev]
      )
    })

    socket.on('ticket:updated', (updated: TicketItem) => {
      setTickets((prev) => {
        if (updated.status === 'resolved') {
          return prev.filter((t) => t.id !== updated.id)
        }
        return prev.some((t) => t.id === updated.id)
          ? prev.map((t) => (t.id === updated.id ? updated : t))
          : [updated, ...prev]
      })
      if (updated.status === 'resolved') {
        setSelectedTicketId((prev) => (prev === updated.id ? null : prev))
        void loadCompletedReport()
      }
    })

    return () => {
      socket.disconnect()
    }
  }, [admin, loadCompletedReport])

  const filteredTickets = useMemo(
    () =>
      tickets.filter((ticket) => {
        if (statusFilter !== 'all' && ticket.status !== statusFilter) {
          return false
        }
        if (dateFilter && toLocalDateKey(ticket.createdAt) !== dateFilter) {
          return false
        }
        return true
      }),
    [tickets, statusFilter, dateFilter]
  )

  const selectedTicket = useMemo(
    () =>
      tickets.find((t) => t.id === selectedTicketId) ??
      completedTickets.find((t) => t.id === selectedTicketId) ??
      null,
    [tickets, completedTickets, selectedTicketId]
  )

  const pendingCount = tickets.filter((t) => t.status === 'pending').length
  const assignedCount = tickets.filter((t) => t.status === 'assigned').length

  const handleSelectTicket = (ticketId: string) => {
    setSaveError(null)
    setSelectedTicketId(ticketId)
  }

  const handleUpdateTicket = async (payload: {
    id: string
    assignedTo?: string | null
    status?: TicketStatus
  }) => {
    setIsSaving(true)
    setSaveError(null)
    const result = await updateTicketApi(payload)
    setIsSaving(false)

    if (result.status === 'unauthorized') {
      onRedirectLogin()
      return
    }
    if (result.status === 'error') {
      setSaveError(result.message)
      return
    }

    const updated = result.data
    setTickets((prev) =>
      updated.status === 'resolved'
        ? prev.filter((t) => t.id !== updated.id)
        : prev.map((t) => (t.id === updated.id ? updated : t))
    )
    if (updated.status === 'resolved') {
      setSelectedTicketId(null)
      void loadCompletedReport()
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

  return (
    <div className="min-h-svh bg-canvas flex flex-col md:flex-row">
      <AdminSidebar
        activeTab={activeTab}
        socketState={socketState}
        adminEmail={admin?.email ?? null}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
      />

      <main className="flex-1 px-6 sm:px-8 lg:px-10 py-8 max-w-[1180px] w-full flex flex-col gap-6">
        {activeTab === 'report' ? (
          <ReportsSection
            incompleteCount={tickets.length}
            pendingCount={pendingCount}
            assignedCount={assignedCount}
            monthlyCompletedCount={monthlyCompletedCount}
            completedTickets={completedTickets}
            loading={loadingReport}
            error={reportError}
            onRefresh={() => void loadCompletedReport()}
            onSelectTicket={handleSelectTicket}
          />
        ) : (
          <ActiveTicketsSection
            totalCount={tickets.length}
            pendingCount={pendingCount}
            assignedCount={assignedCount}
            filteredTickets={filteredTickets}
            statusFilter={statusFilter}
            dateFilter={dateFilter}
            loading={loadingTickets}
            error={loadError}
            onStatusFilterChange={setStatusFilter}
            onDateFilterChange={setDateFilter}
            onClearFilters={() => {
              setStatusFilter('all')
              setDateFilter('')
            }}
            onRefresh={() => void loadActiveTickets()}
            onSelectTicket={handleSelectTicket}
          />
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
