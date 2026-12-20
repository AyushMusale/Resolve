import { BrandMark } from './BrandMark'

export type AdminTab = 'home' | 'report'
export type SocketState = 'connecting' | 'connected' | 'offline'

interface AdminSidebarProps {
  activeTab: AdminTab
  socketState: SocketState
  adminEmail: string | null
  onSelectTab: (tab: AdminTab) => void
  onLogout: () => void
}

export function AdminSidebar({
  activeTab,
  socketState,
  adminEmail,
  onSelectTab,
  onLogout,
}: AdminSidebarProps) {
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
    <aside className="w-full md:w-60 md:min-h-svh shrink-0 bg-surface border-b md:border-b-0 md:border-r border-hairline p-5 flex flex-col justify-between gap-6">
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-2.5 text-[0.95rem] font-medium text-ink">
          <BrandMark />
          <span>Resolve Admin</span>
        </div>

        <nav aria-label="Admin navigation" className="flex md:flex-col gap-1">
          {(
            [
              ['home', 'Home'],
              ['report', 'Report'],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => onSelectTab(tab)}
              className={`min-h-10 px-3 rounded-lg border-0 text-start text-sm font-medium cursor-pointer transition-colors duration-150 ${
                activeTab === tab
                  ? 'bg-accent-soft text-accent'
                  : 'bg-transparent text-ink-secondary hover:bg-canvas hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-3 pt-4 border-t border-hairline">
        <div className="inline-flex items-center gap-2 text-xs text-ink-muted">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${socketDot}`}
          />
          <span>{socketLabel}</span>
        </div>
        {adminEmail && (
          <p className="font-mono text-xs text-ink-secondary truncate">
            {adminEmail}
          </p>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="min-h-9 px-3 rounded-lg border border-hairline-strong bg-surface-tint text-sm font-medium text-ink-secondary cursor-pointer text-start transition-colors duration-150 hover:border-ink hover:text-ink"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}
