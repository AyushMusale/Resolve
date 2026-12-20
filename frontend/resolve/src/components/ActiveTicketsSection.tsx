import type { TicketItem } from '../lib/tickets'
import { AdminTicketCard } from './AdminTicketCard'

export type StatusFilter = 'all' | 'pending' | 'assigned'

interface ActiveTicketsSectionProps {
  totalCount: number
  pendingCount: number
  assignedCount: number
  filteredTickets: TicketItem[]
  statusFilter: StatusFilter
  dateFilter: string
  loading: boolean
  error: string | null
  onStatusFilterChange: (filter: StatusFilter) => void
  onDateFilterChange: (date: string) => void
  onClearFilters: () => void
  onRefresh: () => void
  onSelectTicket: (ticketId: string) => void
}

export function ActiveTicketsSection({
  totalCount,
  pendingCount,
  assignedCount,
  filteredTickets,
  statusFilter,
  dateFilter,
  loading,
  error,
  onStatusFilterChange,
  onDateFilterChange,
  onClearFilters,
  onRefresh,
  onSelectTicket,
}: ActiveTicketsSectionProps) {
  return (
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
                onClick={() => onStatusFilterChange(value)}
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
          <label htmlFor="admin-date-filter" className="text-xs text-ink-muted">
            Created date
          </label>
          <input
            id="admin-date-filter"
            type="date"
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value)}
            className="min-h-9 px-3 rounded-lg border border-border-input bg-surface text-sm"
          />
        </div>

        {(statusFilter !== 'all' || dateFilter) && (
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-9 px-3 rounded-lg border border-hairline-strong bg-transparent text-sm text-ink-secondary cursor-pointer hover:text-ink hover:bg-canvas-alt"
          >
            Clear filters
          </button>
        )}

        <button
          type="button"
          onClick={onRefresh}
          className="ms-auto min-h-9 px-3.5 rounded-lg border border-hairline-strong bg-surface-tint text-sm font-medium text-ink-secondary cursor-pointer hover:border-accent hover:text-accent"
        >
          Refresh
        </button>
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
          <h2 className="text-base font-medium text-ink">No matching tickets</h2>
          <p className="text-sm text-ink-muted">
            {totalCount === 0
              ? 'New pending tickets will appear here automatically.'
              : 'Try clearing the current date or status filter.'}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {filteredTickets.map((ticket) => (
            <AdminTicketCard
              key={ticket.id}
              ticket={ticket}
              onSelect={onSelectTicket}
            />
          ))}
        </ul>
      )}
    </>
  )
}
