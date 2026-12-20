export type TicketStatus = 'pending' | 'assigned' | 'resolved'

export interface TicketItem {
  id: string
  name: string
  email: string
  problemDescription: string
  assignedTo: string | null
  status: TicketStatus
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface EmployeeItem {
  id: string
  name: string
  email: string
  createdAt: string
  updatedAt: string
}

export const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://localhost:5000'

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const STATUS_META: Record<
  TicketStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  pending: {
    label: 'Pending',
    dotClass: 'bg-[#b57400]',
    badgeClass: 'bg-[#fbf4e4] border-[#e7d2a3] text-[#7a4e00]',
  },
  assigned: {
    label: 'Assigned',
    dotClass: 'bg-accent',
    badgeClass: 'bg-accent-soft border-success-border text-accent',
  },
  resolved: {
    label: 'Resolved',
    dotClass: 'bg-ink-secondary',
    badgeClass: 'bg-surface-tint border-hairline-strong text-ink-secondary',
  },
}

export function formatTicketDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
