import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  STATUS_META,
  formatTicketDate,
  type EmployeeItem,
  type TicketItem,
  type TicketStatus,
} from '../lib/tickets'

interface TicketDetailsModalProps {
  ticket: TicketItem
  employees: EmployeeItem[]
  isSaving: boolean
  error: string | null
  onClose: () => void
  onUpdate: (payload: {
    id: string
    assignedTo?: string | null
    status?: TicketStatus
  }) => Promise<void>
}

export function TicketDetailsModal({
  ticket,
  employees,
  isSaving,
  error,
  onClose,
  onUpdate,
}: TicketDetailsModalProps) {
  const [assignee, setAssignee] = useState(ticket.assignedTo ?? '')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [localError, setLocalError] = useState<string | null>(null)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const comboboxRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) {
      dialog.showModal()
    }
    const handleCancel = (event: Event) => {
      event.preventDefault()
      onClose()
    }
    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [onClose])

  useEffect(() => {
    if (!dropdownOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false)
        setActiveIndex(-1)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [dropdownOpen])

  const filteredEmployees = useMemo(() => {
    const query = assignee.trim().toLowerCase()
    if (!query) return employees
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(query) ||
        emp.email.toLowerCase().includes(query)
    )
  }, [employees, assignee])

  const selectEmployee = (emp: EmployeeItem) => {
    setAssignee(emp.name)
    setDropdownOpen(false)
    setActiveIndex(-1)
    setLocalError(null)
  }

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!dropdownOpen) {
        setDropdownOpen(true)
        setActiveIndex(filteredEmployees.length > 0 ? 0 : -1)
        return
      }
      if (filteredEmployees.length === 0) return
      setActiveIndex((prev) => (prev + 1) % filteredEmployees.length)
      return
    }

    if (event.key === 'ArrowUp') {
      if (!dropdownOpen || filteredEmployees.length === 0) return
      event.preventDefault()
      setActiveIndex((prev) =>
        prev <= 0 ? filteredEmployees.length - 1 : prev - 1
      )
      return
    }

    if (event.key === 'Enter' && dropdownOpen && activeIndex >= 0) {
      const chosen = filteredEmployees[activeIndex]
      if (chosen) {
        event.preventDefault()
        selectEmployee(chosen)
      }
      return
    }

    if (event.key === 'Escape' && dropdownOpen) {
      event.preventDefault()
      event.stopPropagation()
      setDropdownOpen(false)
      setActiveIndex(-1)
    }
  }

  const statusMeta = STATUS_META[ticket.status]

  const handleAssignSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = assignee.trim()
    if (!trimmed) {
      setLocalError('Enter or select an employee to assign')
      return
    }
    setDropdownOpen(false)
    setLocalError(null)
    await onUpdate({ id: ticket.id, assignedTo: trimmed })
  }

  const handleStatusToggle = async () => {
    setLocalError(null)
    if (ticket.status === 'pending') {
      const trimmed = assignee.trim()
      if (!trimmed) {
        setLocalError('Assign an engineer before changing status to assigned')
        return
      }
      setDropdownOpen(false)
      await onUpdate({ id: ticket.id, assignedTo: trimmed, status: 'assigned' })
      return
    }
    if (ticket.status === 'assigned') {
      await onUpdate({ id: ticket.id, status: 'resolved' })
    }
  }

  const displayError = localError ?? error
  const activeOptionId =
    dropdownOpen && activeIndex >= 0 && filteredEmployees[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ticket-detail-heading"
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose()
        }
      }}
      className="m-auto w-[min(92vw,600px)] p-0 overflow-visible rounded-2xl border border-hairline bg-surface text-ink shadow-soft backdrop:bg-ink/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-6 sm:p-7 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-hairline">
          <div className="flex flex-col gap-2">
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
            </div>
            <h2
              id="ticket-detail-heading"
              className="text-xl font-medium tracking-[-0.02em] text-ink"
            >
              Ticket details
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close ticket details"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-hairline bg-surface-tint text-ink-secondary inline-flex items-center justify-center cursor-pointer transition-colors duration-150 hover:border-hairline-strong hover:text-ink"
          >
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
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-ink-muted">Employee name</dt>
            <dd className="font-medium text-ink">{ticket.name}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-ink-muted">Employee email</dt>
            <dd className="font-mono text-[0.84375rem] text-ink break-all">
              {ticket.email}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-ink-muted">
              {ticket.completedAt ? 'Resolved at' : 'Created'}
            </dt>
            <dd className="font-mono text-xs text-ink-secondary tabular-nums">
              {formatTicketDate(ticket.completedAt ?? ticket.createdAt)}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-ink-muted">Assigned to</dt>
            <dd className="text-ink">{ticket.assignedTo ?? 'Unassigned'}</dd>
          </div>
        </dl>

        <div className="p-4 rounded-xl bg-surface-tint border border-hairline flex flex-col gap-1.5">
          <span className="text-xs text-ink-muted">Problem description</span>
          <p className="text-[0.95rem] leading-relaxed text-ink whitespace-pre-wrap">
            {ticket.problemDescription}
          </p>
        </div>

        {ticket.status !== 'resolved' && (
          <form onSubmit={handleAssignSubmit} className="flex flex-col gap-3">
          <label
            htmlFor="detail-assigned-to"
            className="text-sm font-medium text-ink"
          >
            Assign engineer
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div ref={comboboxRef} className="relative flex-1">
              <input
                id="detail-assigned-to"
                type="text"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={dropdownOpen}
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                maxLength={120}
                placeholder="Search employee name or email"
                value={assignee}
                onFocus={() => {
                  setDropdownOpen(true)
                  setActiveIndex(-1)
                }}
                onChange={(e) => {
                  setAssignee(e.target.value)
                  setDropdownOpen(true)
                  setActiveIndex(-1)
                  if (localError) setLocalError(null)
                }}
                onKeyDown={handleInputKeyDown}
                className="w-full min-h-11 ps-3.5 pe-9 rounded-lg border border-border-input bg-surface text-[max(1rem,1em)] placeholder:text-[#7c828a] hover:border-ink-secondary transition-colors duration-150"
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label={
                  dropdownOpen ? 'Close employee list' : 'Open employee list'
                }
                onClick={() => {
                  setDropdownOpen((prev) => !prev)
                  setActiveIndex(-1)
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md border-0 bg-transparent text-ink-muted inline-flex items-center justify-center cursor-pointer hover:text-ink"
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
                  className={`transition-transform duration-150 ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {dropdownOpen && (
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-label="Employees"
                  className="absolute z-30 left-0 right-0 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-hairline-strong bg-surface p-1 shadow-float"
                >
                  {filteredEmployees.length === 0 ? (
                    <li className="px-3 py-2.5 text-sm text-ink-muted">
                      No matching employees
                    </li>
                  ) : (
                    filteredEmployees.map((emp, index) => {
                      const isActive = index === activeIndex
                      const isSelected = assignee.trim() === emp.name
                      return (
                        <li
                          key={emp.id}
                          id={`${listboxId}-opt-${index}`}
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setActiveIndex(index)}
                          onMouseDown={(e) => {
                            e.preventDefault()
                            selectEmployee(emp)
                          }}
                          className={`px-3 py-2 rounded-lg cursor-pointer flex items-center justify-between gap-2 transition-colors duration-100 ${
                            isActive
                              ? 'bg-accent-soft text-accent'
                              : isSelected
                                ? 'bg-surface-tint text-ink'
                                : 'text-ink hover:bg-canvas'
                          }`}
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-medium truncate">
                              {emp.name}
                            </span>
                            <span className="font-mono text-xs text-ink-muted truncate">
                              {emp.email}
                            </span>
                          </div>
                          {isSelected && (
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                              className="shrink-0 text-accent"
                            >
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                          )}
                        </li>
                      )
                    })
                  )}
                </ul>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 px-5 rounded-lg border border-hairline-strong bg-surface-tint text-ink text-sm font-medium cursor-pointer shrink-0 transition-[background-color,border-color,color] duration-150 hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-60 disabled:cursor-wait"
            >
              {isSaving
                ? 'Saving…'
                : ticket.status === 'pending'
                  ? 'Assign ticket'
                  : 'Update assignee'}
            </button>
          </div>
        </form>
        )}

        {displayError && (
          <p
            role="alert"
            className="p-3 rounded-lg bg-danger-bg border border-danger-border text-danger text-sm"
          >
            {displayError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-hairline">
          <span className="font-mono text-xs text-ink-muted break-all">
            ID: {ticket.id}
          </span>

          {ticket.status !== 'resolved' && (
            <button
              type="button"
              disabled={isSaving}
              onClick={handleStatusToggle}
              className="min-h-11 px-5 rounded-lg border-0 bg-accent text-white text-sm font-medium cursor-pointer transition-[background-color,scale,opacity] duration-150 hover:bg-accent-hover active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait"
            >
              {isSaving
                ? 'Updating…'
                : ticket.status === 'pending'
                  ? 'Mark as assigned'
                  : 'Mark as resolved'}
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}
