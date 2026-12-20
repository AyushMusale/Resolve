import { BrandMark } from './BrandMark'

export function AboutFooter() {
  return (
    <footer
      aria-labelledby="about-heading"
      className="w-full bg-enclosure text-enclosure-text px-6 sm:px-12 lg:px-16 py-12 border-t border-enclosure-line"
    >
      <div className="max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-[1.5fr_1fr_1fr] gap-8 lg:gap-14">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <BrandMark accent />
            <h3
              id="about-heading"
              className="text-[0.96875rem] font-medium text-white"
            >
              About XYZ Electronics
            </h3>
          </div>
          <p className="text-[0.9rem] leading-relaxed text-enclosure-muted">
            XYZ Electronics Manufacturing designs and assembles high-reliability
            PCB modules, power controllers, and embedded sensor assemblies for
            industrial partners. Our internal help desk keeps every SMT line,
            test bench, and engineering workstation running smoothly.
          </p>
        </div>

        <div>
          <h3 className="text-[0.96875rem] font-medium text-white mb-3">
            Plant &amp; support hours
          </h3>
          <ul className="flex flex-col gap-1.5 text-[0.9rem] leading-relaxed text-enclosure-muted">
            <li>Plot 42, Industrial Tech Park, Pune</li>
            <li>Mon – Sat: 06:00 – 22:00 IST</li>
            <li>Floor escalations: Shift B / C desk</li>
          </ul>
        </div>

        <div>
          <h3 className="text-[0.96875rem] font-medium text-white mb-3">
            Contact desk
          </h3>
          <ul className="flex flex-col gap-1.5 text-[0.9rem] leading-relaxed text-enclosure-muted">
            <li>
              Email{' '}
              <span className="font-mono text-[0.84375rem] text-enclosure-accent">
                support@xyzelectronics.example
              </span>
            </li>
            <li>
              Extension{' '}
              <span className="font-mono text-[0.84375rem] text-enclosure-accent tabular-nums">
                Ext. 4120
              </span>
            </li>
            <li>
              Avg. response{' '}
              <span className="font-mono text-[0.84375rem] text-enclosure-accent tabular-nums">
                &lt; 2 hrs
              </span>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
