import type { TicketItem } from '../lib/tickets'
import { AdminTicketCard } from './AdminTicketCard'

interface ReportsSectionProps {
  incompleteCount: number
  pendingCount: number
  assignedCount: number
  monthlyCompletedCount: number
  completedTickets: TicketItem[]
  loading: boolean
  error: string | null
  onRefresh: () => void
  onSelectTicket: (ticketId: string) => void
}

export function ReportsSection({
  incompleteCount,
  pendingCount,
  assignedCount,
  monthlyCompletedCount,
  completedTickets,
  loading,
  error,
  onRefresh,
  onSelectTicket,
}: ReportsSectionProps) {
  const monthLabel = new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-[-0.02em] text-ink">
            Reports
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Active workload and resolved tickets for {monthLabel}.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="min-h-9 px-3.5 rounded-lg border border-hairline-strong bg-surface-tint text-sm font-medium text-ink-secondary cursor-pointer hover:border-accent hover:text-accent"
        >
          Refresh
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-hairline rounded-xl p-5 flex flex-col gap-1">
          <span className="text-xs text-ink-muted">Total incomplete</span>
          <span className="font-mono text-2xl font-medium text-ink tabular-nums">
            {incompleteCount}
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
        <div className="bg-surface border border-success-border rounded-xl p-5 flex flex-col gap-1">
          <span className="text-xs text-ink-muted">Completed this month</span>
          <span className="font-mono text-2xl font-medium text-accent tabular-nums">
            {monthlyCompletedCount}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-base font-medium text-ink">Completed tickets</h2>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {completedTickets.length} total resolved
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-danger-bg border border-danger-border text-danger text-sm"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div
            className="flex flex-col gap-3"
            aria-label="Loading completed tickets"
          >
            {[0, 1].map((i) => (
              <div
                key={i}
                className="bg-surface border border-hairline rounded-xl p-5 flex flex-col gap-2.5"
              >
                <div className="h-4 w-36 rounded bg-canvas-alt" />
                <div className="h-3.5 w-full max-w-[520px] rounded bg-canvas-alt" />
              </div>
            ))}
          </div>
        ) : completedTickets.length === 0 ? (
          <div className="bg-surface border border-hairline rounded-xl p-10 text-center flex flex-col gap-1.5">
            <h3 className="text-base font-medium text-ink">
              No completed tickets yet
            </h3>
            <p className="text-sm text-ink-muted">
              Tickets marked as resolved will appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {completedTickets.map((ticket) => (
              <AdminTicketCard
                key={ticket.id}
                ticket={ticket}
                completed
                onSelect={onSelectTicket}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
