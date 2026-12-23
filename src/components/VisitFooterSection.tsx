import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { useBookingStore } from '../store/useBookingStore.ts'
import { scrollToSectionBypassDetent } from '../utils/scrollController.ts'
import { Reveal } from './Reveal.tsx'

export function VisitFooterSection() {
  const { enter3DMode } = useBookingStore()

  return (
    <>
      {/* === ARCHITECTURAL MANIFESTO BAND === */}
      <aside
        aria-label="Architectural philosophy"
        className="relative border-t border-b border-[#C8A26A]/15 px-5 py-24 sm:px-9 lg:py-32"
      >
        <Reveal className="mx-auto max-w-4xl text-center">
          <p className="font-mono text-[9.5px] tracking-[0.3em] text-[#C8A26A]/85">
            PHILOSOPHY · BRERA
          </p>
          <blockquote className="mt-6 font-serif text-[34px] italic leading-[1.18] font-normal tracking-[0.01em] text-[#F4EFEA] sm:text-[48px] lg:text-[56px]">
            “Architecture shapes the silence; fire shapes the course.”
          </blockquote>
          <p className="mt-7 font-mono text-[10px] tracking-[0.26em] text-[#C9BEB0]/70">
            45°28&apos;20&quot;N · 9°11&apos;16&quot;E — VIA BRERA, MILAN
          </p>
        </Reveal>
      </aside>

      {/* === MODERNIZED 4-COLUMN HAIRLINE FOOTER (#visit) === */}
      <footer
        id="visit"
        aria-labelledby="visit-heading"
        className="relative bg-[#0B0908] px-5 pt-20 pb-10 sm:px-9 lg:pt-24"
      >
        <div className="mx-auto max-w-6xl">
          <h2 id="visit-heading" className="sr-only">
            Visit VESPER Milan
          </h2>

          <Reveal>
            <div className="grid grid-cols-1 border-t border-b border-[#C8A26A]/15 sm:grid-cols-2 lg:grid-cols-4">
              {/* Column 1: Address & Directions */}
              <div className="border-b border-[#C8A26A]/15 py-8 sm:border-r sm:pr-7 lg:border-b-0">
                <p className="font-mono text-[9.5px] tracking-[0.24em] text-[#C8A26A]">
                  01 · ADDRESS &amp; DIRECTIONS
                </p>
                <address className="mt-4 not-italic">
                  <p className="font-serif text-[22px] leading-snug text-[#F4EFEA]">
                    Via Brera 24
                  </p>
                  <p className="mt-1 text-[13px] text-[#C9BEB0]">
                    20121 Milan · Italy
                  </p>
                  <p className="mt-3 text-[12px] leading-relaxed text-[#C9BEB0]/70">
                    Steps from Pinacoteca di Brera. Private courtyard arrival
                    via Vicolo Fiori.
                  </p>
                  <a
                    href="mailto:concierge@vesper-milan.it"
                    className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.16em] text-[#C8A26A] transition-colors hover:text-[#FFF1D6]"
                  >
                    <span>CONCIERGE@VESPER-MILAN.IT</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </address>
              </div>

              {/* Column 2: Hours & Service */}
              <div className="border-b border-[#C8A26A]/15 py-8 sm:pl-7 lg:border-r lg:border-b-0 lg:px-7">
                <p className="font-mono text-[9.5px] tracking-[0.24em] text-[#C8A26A]">
                  02 · HOURS &amp; SERVICE
                </p>
                <dl className="mt-4 space-y-3.5 text-[13px]">
                  <div>
                    <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/60">
                      DINNER SEATING
                    </dt>
                    <dd className="mt-1 font-mono text-[12px] tracking-[0.06em] text-[#F4EFEA]">
                      Tue – Sun · 18:00 – 00:00
                    </dd>
                    <dd className="mt-0.5 text-[12px] text-[#C9BEB0]/75">
                      Closed Mondays
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/60">
                      DRESS CODE
                    </dt>
                    <dd className="mt-1 text-[13px] text-[#D8CEC2]">
                      Smart Elegant
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Column 3: Navigation */}
              <div className="border-b border-[#C8A26A]/15 py-8 sm:border-r sm:border-b-0 sm:pr-7 lg:px-7">
                <p className="font-mono text-[9.5px] tracking-[0.24em] text-[#C8A26A]">
                  03 · NAVIGATION
                </p>
                <nav aria-label="Footer navigation" className="mt-4">
                  <ul className="space-y-3 font-mono text-[11px] tracking-[0.16em] text-[#D8CEC2]">
                    <li>
                      <button
                        type="button"
                        onClick={() => enter3DMode({ zone: 'all' })}
                        className="cursor-pointer transition-colors hover:text-[#C8A26A]"
                      >
                        3D FLOOR PLAN
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => scrollToSectionBypassDetent('menus')}
                        className="cursor-pointer transition-colors hover:text-[#C8A26A]"
                      >
                        TASTING MENUS
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => scrollToSectionBypassDetent('spaces')}
                        className="cursor-pointer transition-colors hover:text-[#C8A26A]"
                      >
                        FOUR SPACES
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() =>
                          enter3DMode({
                            zone: 'vault',
                            menuId: 'vault-grand',
                          })
                        }
                        className="cursor-pointer text-[#C9BEB0]/80 transition-colors hover:text-[#C8A26A]"
                      >
                        PRIVATE VAULT
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>

              {/* Column 4: Direct Reservation CTA */}
              <div className="flex flex-col justify-between py-8 sm:pl-7">
                <div>
                  <p className="font-mono text-[9.5px] tracking-[0.24em] text-[#C8A26A]">
                    04 · RESERVATIONS
                  </p>
                  <p className="mt-4 font-serif text-[21px] leading-snug text-[#F4EFEA]">
                    Select your exact table and preview its sightline in 3D.
                  </p>
                </div>

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => enter3DMode({ zone: 'all' })}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#C8A26A] bg-[#C8A26A] px-4 font-mono text-[10px] font-medium tracking-[0.18em] text-[#0E0C0B] transition-colors hover:bg-[#d8b47c]"
                  >
                    <span>RETURN TO 3D FLOOR PLAN</span>
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      enter3DMode({ zone: 'counter', menuId: 'omakase-9' })
                    }
                    className="flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-[#C8A26A]/30 px-4 font-mono text-[9.5px] tracking-[0.16em] text-[#C9BEB0] transition-colors hover:border-[#C8A26A]/70 hover:text-[#FFF1D6]"
                  >
                    <span>CHEF&apos;S COUNTER OMAKASE</span>
                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Monumental Full-Width Display Wordmark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none overflow-hidden pt-14 pb-8 text-center"
          >
            <p className="mr-[-0.18em] font-serif text-[clamp(4rem,15vw,13rem)] leading-[0.82] font-normal tracking-[0.18em] text-[#C8A26A]/[0.08]">
              VESPER
            </p>
          </div>

          {/* Bottom Legal & Author Credit Hairline */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#C8A26A]/15 pt-6 font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]/70 sm:flex-row">
            <span>© 2026 VESPER</span>
            <span>
              Designed &amp; Engineered by{' '}
              <a
                href="https://lvukovic.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C8A26A] underline decoration-[#C8A26A]/40 underline-offset-4 transition-colors hover:text-[#FFF1D6]"
              >
                Luka Vuković
              </a>
            </span>
          </div>
        </div>
      </footer>
    </>
  )
}
