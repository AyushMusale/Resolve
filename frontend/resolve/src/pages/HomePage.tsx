import heroPcb from '../assets/hero-pcb.jpg'
import { AboutFooter } from '../components/AboutFooter'
import { BrandMark } from '../components/BrandMark'
import { RaiseTicketForm } from '../components/RaiseTicketForm'

interface HomePageProps {
  onNavigateMyTickets: () => void
  onScrollToSection: (sectionId: string) => void
}

const workflowSteps = [
  {
    num: '01',
    title: 'Log the ticket',
    desc: 'Saved immediately with status pending and a reference ID',
  },
  {
    num: '02',
    title: 'Engineer assigned',
    desc: 'Desk administrators route the issue to the right lead',
  },
  {
    num: '03',
    title: 'Resolved and closed',
    desc: 'Track progress anytime using your email in My tickets',
  },
]

const supportAreas = [
  'SMT assembly',
  'PCB test bench',
  'Calibration',
  'Workstations',
]

export function HomePage({
  onNavigateMyTickets,
  onScrollToSection,
}: HomePageProps) {
  return (
    <main>
      <section
        id="home"
        aria-labelledby="hero-heading"
        className="hero-blueprint-bg relative min-h-svh flex flex-col justify-center px-6 sm:px-12 lg:px-16 pt-24 pb-24 lg:pt-16 bg-canvas overflow-hidden"
      >
        <div className="w-full max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center gap-10 lg:gap-16">
          <div className="animate-hero-enter flex flex-col items-start gap-6">
            <div className="inline-flex items-center gap-2.5 text-[0.9375rem] font-medium text-ink-secondary">
              <BrandMark />
              <span>Resolve</span>
              <span className="font-mono text-[0.8125rem] font-normal text-accent tabular-nums">
                Plant 01 · Help desk
              </span>
            </div>

            <h1
              id="hero-heading"
              className="text-[clamp(2.5rem,4.9vw,4.1rem)] font-medium tracking-[-0.03em] leading-[1.05] text-ink max-w-[18ch] lg:max-w-[14ch]"
            >
              Help Desk of XYZ Electronics
            </h1>

            <blockquote className="max-w-[46ch] text-[clamp(1.0625rem,1.55vw,1.25rem)] font-normal leading-relaxed text-ink-secondary border-s-2 border-accent ps-4">
              &ldquo;Every circuit matters. When something slows your floor
              down, our team gets it back online with precision.&rdquo;
            </blockquote>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onScrollToSection('raise-ticket')}
                className="inline-flex items-center justify-center gap-2 min-h-12 px-6 rounded-lg border-0 bg-accent text-white text-[0.96875rem] font-medium cursor-pointer transition-[background-color,scale] duration-150 ease-out hover:bg-accent-hover active:scale-[0.98]"
              >
                <span>Raise a ticket</span>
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
                  <path d="M12 5v14" />
                  <path d="m19 12-7 7-7-7" />
                </svg>
              </button>

              <a
                href="/my-tickets"
                onClick={(e) => {
                  e.preventDefault()
                  onNavigateMyTickets()
                }}
                className="inline-flex items-center gap-1.5 min-h-11 px-1 text-[0.96875rem] font-medium text-ink-secondary no-underline border-b border-transparent transition-[color,border-color] duration-150 ease-out hover:text-accent hover:border-accent"
              >
                Check my tickets
                <span aria-hidden="true">→</span>
              </a>
            </div>

            <div className="w-full max-w-[460px] grid grid-cols-3 gap-3 sm:gap-4 pt-6 border-t border-hairline">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[1.0625rem] font-medium text-ink tabular-nums">
                  3
                </span>
                <span className="text-[0.8125rem] text-ink-muted">
                  SMT lines
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[1.0625rem] font-medium text-ink tabular-nums">
                  16h
                </span>
                <span className="text-[0.8125rem] text-ink-muted">
                  Daily coverage
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[1.0625rem] font-medium text-ink tabular-nums">
                  &lt; 2h
                </span>
                <span className="text-[0.8125rem] text-ink-muted">
                  First response
                </span>
              </div>
            </div>
          </div>

          <figure className="animate-hero-enter-delayed relative p-4 border border-hairline rounded-[20px] bg-surface-tint shadow-soft">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 border-accent rounded-tl-[6px]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 border-accent rounded-br-[6px]"
            />
            <div className="rounded-xl overflow-hidden aspect-[4/3] bg-[#e4e1d8]">
              <img
                src={heroPcb}
                alt="Matte green printed circuit board with surface-mount microchips and gold-plated pads"
                className="w-full h-full object-cover"
                width="1200"
                height="900"
              />
            </div>
            <figcaption className="flex items-center justify-between gap-3 pt-3 px-1 text-[0.8125rem] text-ink-muted">
              <span className="inline-flex items-center gap-2 text-ink-secondary font-medium">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-accent shrink-0"
                />
                Support desk active
              </span>
              <span className="font-mono text-xs tabular-nums text-ink-muted">
                SMT · PCB · Test lab
              </span>
            </figcaption>
          </figure>
        </div>

        <button
          type="button"
          aria-label="Scroll down to raise a ticket"
          onClick={() => onScrollToSection('raise-ticket')}
          className="absolute left-1/2 -translate-x-1/2 bottom-6 w-11 h-11 rounded-full border border-hairline-strong bg-surface text-ink-secondary inline-flex items-center justify-center cursor-pointer shadow-[0_4px_12px_-6px_rgb(21_24_28/0.14)] transition-[border-color,color,background-color,scale] duration-150 ease-out hover:border-accent hover:text-accent hover:bg-accent-soft active:scale-95"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 5v14" />
            <path d="m19 12-7 7-7-7" />
          </svg>
        </button>
      </section>

      <section
        id="raise-ticket"
        aria-labelledby="support-heading"
        className="relative min-h-svh flex flex-col justify-between bg-canvas-alt border-t border-hairline"
      >
        <button
          type="button"
          aria-label="Scroll back up to home"
          onClick={() => onScrollToSection('home')}
          className="absolute left-1/2 -translate-x-1/2 top-6 w-11 h-11 rounded-full border border-hairline-strong bg-surface text-ink-secondary inline-flex items-center justify-center cursor-pointer shadow-[0_4px_12px_-6px_rgb(21_24_28/0.14)] transition-[border-color,color,background-color,scale] duration-150 ease-out hover:border-accent hover:text-accent hover:bg-accent-soft active:scale-95"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
        </button>

        <div className="flex-1 flex items-center justify-center px-6 sm:px-12 lg:px-16 pt-28 pb-16">
          <div className="w-full max-w-[1120px] grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] items-start gap-10 lg:gap-16">
            <aside className="flex flex-col gap-7 lg:pt-3">
              <div className="flex flex-col gap-3">
                <span className="font-mono text-[0.8125rem] text-accent">
                  Internal support
                </span>
                <h2
                  id="support-heading"
                  className="text-[clamp(1.75rem,3vw,2.35rem)] font-medium tracking-[-0.025em] leading-[1.14] text-ink"
                >
                  Report an issue on the floor
                </h2>
                <p className="text-base leading-relaxed text-ink-secondary max-w-[40ch]">
                  Submit line faults, test bench failures, or workstation
                  requests directly to the maintenance and IT desk.
                </p>
              </div>

              <ol className="flex flex-col border-t border-hairline">
                {workflowSteps.map((step) => (
                  <li
                    key={step.num}
                    className="grid grid-cols-[36px_minmax(0,1fr)] items-baseline gap-3 py-4 border-b border-hairline"
                  >
                    <span className="font-mono text-[0.8125rem] text-accent tabular-nums">
                      {step.num}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[0.96875rem] font-medium text-ink">
                        {step.title}
                      </span>
                      <span className="text-sm text-ink-muted">{step.desc}</span>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap gap-2" aria-label="Supported areas">
                {supportAreas.map((area) => (
                  <span
                    key={area}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-tint border border-hairline text-sm text-ink-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-accent"
                    />
                    {area}
                  </span>
                ))}
              </div>
            </aside>

            <RaiseTicketForm />
          </div>
        </div>

        <AboutFooter />
      </section>
    </main>
  )
}
