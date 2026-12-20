import {
  STATUS_META,
  formatTicketDate,
  type TicketItem,
} from '../lib/tickets'

interface AdminTicketCardProps {
  ticket: TicketItem
  completed?: boolean
  onSelect: (ticketId: string) => void
}

export function AdminTicketCard({
  ticket,
  completed = false,
  onSelect,
}: AdminTicketCardProps) {
  const statusMeta = STATUS_META[ticket.status]

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(ticket.id)}
        className={`w-full text-start bg-surface border border-hairline rounded-xl p-5 shadow-[0_2px_8px_-4px_rgb(21_24_28/0.08)] cursor-pointer flex flex-col gap-2.5 transition-[border-color] duration-150 ${
          completed ? 'hover:border-hairline-strong' : 'hover:border-accent'
        }`}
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
            <span className="text-sm font-medium text-ink">{ticket.name}</span>
            <span className="font-mono text-xs text-ink-muted">
              {ticket.email}
            </span>
          </div>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {completed
              ? `Resolved ${formatTicketDate(ticket.completedAt ?? ticket.updatedAt)}`
              : formatTicketDate(ticket.createdAt)}
          </span>
        </div>

        <p className="text-[0.95rem] leading-relaxed text-ink-secondary line-clamp-2">
          {ticket.problemDescription}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pt-0.5">
          <span>
            {completed ? 'Handled by:' : 'Assigned to:'}{' '}
            <span className="font-medium text-ink-secondary">
              {ticket.assignedTo ?? 'Unassigned'}
            </span>
          </span>
          <span className="font-medium text-accent">
            {completed ? 'View details' : 'Open details'}
          </span>
        </div>
      </button>
    </li>
  )
}
