import { useEffect, useRef, useState } from 'react'

interface FloatingMenuProps {
  onNavigateHome: () => void
  onNavigateRaiseTicket: () => void
  onNavigateMyTickets: () => void
}

const menuLinkClass =
  'inline-flex items-center min-h-10 px-3 sm:px-4 rounded-full text-sm sm:text-[0.9375rem] font-medium text-ink whitespace-nowrap no-underline transition-[background-color,color] duration-150 ease-out hover:bg-accent-soft hover:text-accent'

export function FloatingMenu({
  onNavigateHome,
  onNavigateRaiseTicket,
  onNavigateMyTickets,
}: FloatingMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    action: () => void
  ) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    setOpen(false)
    action()
  }

  return (
    <nav
      ref={containerRef}
      aria-label="Quick navigation"
      className="fixed top-4 right-4 sm:top-6 sm:right-6 z-40 flex flex-row-reverse items-center gap-2"
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={open}
        aria-controls="quick-nav-menu"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-12 h-12 rounded-full border inline-flex items-center justify-center cursor-pointer backdrop-blur-md shadow-float transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-95 ${
          open
            ? 'bg-ink border-ink text-white'
            : 'bg-surface/90 border-hairline-strong text-ink hover:bg-surface hover:border-ink-secondary'
        }`}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>

      {open && (
        <div
          id="quick-nav-menu"
          className="animate-menu-open origin-right flex items-center gap-1 p-1 rounded-full border border-hairline-strong bg-surface/92 backdrop-blur-md shadow-float"
        >
          <a
            href="/#home"
            className={menuLinkClass}
            onClick={(e) => handleLinkClick(e, onNavigateHome)}
          >
            Home
          </a>
          <a
            href="/#raise-ticket"
            className={menuLinkClass}
            onClick={(e) => handleLinkClick(e, onNavigateRaiseTicket)}
          >
            Raise Ticket
          </a>
          <a
            href="/my-tickets"
            className={menuLinkClass}
            onClick={(e) => handleLinkClick(e, onNavigateMyTickets)}
          >
            My Tickets
          </a>
        </div>
      )}
    </nav>
  )
}
