interface BrandMarkProps {
  accent?: boolean
}

export function BrandMark({ accent = false }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`w-7 h-7 rounded-[7px] inline-flex items-center justify-center shrink-0 ${
        accent ? 'bg-accent text-white' : 'bg-ink text-canvas'
      }`}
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
      >
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <path d="M9 1v5M15 1v5M9 18v5M15 18v5M1 9h5M1 15h5M18 9h5M18 15h5" />
      </svg>
    </span>
  )
}
