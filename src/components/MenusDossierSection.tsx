import { ArrowUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PAIRING_OPTIONS, TASTING_MENUS } from '../data/menus.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import type {
  PairingOptionId,
  TastingMenuId,
  ZoneId,
} from '../types/reservation.ts'
import { Reveal } from './Reveal.tsx'
import { SmoothHeight } from './SmoothHeight.tsx'

interface MenuCourse {
  roman: string
  title: string
  detail: string
}

const MENU_COURSES: Record<TastingMenuId, readonly MenuCourse[]> = {
  'seasonal-7': [
    {
      roman: 'I',
      title: 'Ligurian Amberjack Crudo',
      detail: 'Green fig leaf oil, sea fennel & preserved Bergamot zest',
    },
    {
      roman: 'II',
      title: 'Charred Celeriac Velouté',
      detail: 'Toasted Piedmont hazelnut praline & smoked alpine whey',
    },
    {
      roman: 'III',
      title: 'Wild Mediterranean Sea Bass',
      detail: 'Saffron fumet, braised baby leek & crispy fish skin',
    },
    {
      roman: 'IV',
      title: 'Dry-Aged Alpine Venison',
      detail: 'Fermented black garlic glaze, juniper embers & bitter radicchio',
    },
  ],
  'omakase-9': [
    {
      roman: 'I',
      title: 'Bluefin Otoro Prelude',
      detail: 'Aged white soy, freshly grated wasabi & crispy kombu ash',
    },
    {
      roman: 'II',
      title: 'Binchotan Red Mediterranean Prawns',
      detail: 'Kissed over white oak embers with warm coral bisque',
    },
    {
      roman: 'III',
      title: 'Hand-Cut Tajarin',
      detail: '36-month Vacche Rosse Parmigiano & shaved Norcia black truffle',
    },
    {
      roman: 'IV',
      title: 'Hearth-Seared Wagyu Ribeye Cap',
      detail: 'Smoked bone marrow tare & fermented damson plum reduction',
    },
  ],
  'vault-grand': [
    {
      roman: 'I',
      title: 'Oscietra Caviar Service',
      detail: 'Warm buckwheat blinis, cultured Alpine cream & chive blossom',
    },
    {
      roman: 'II',
      title: 'Roasted Breton Lobster',
      detail: 'Franciacorta Riserva sabayon & grilled white asparagus',
    },
    {
      roman: 'III',
      title: 'Alba White Truffle Risotto',
      detail: 'Aged Acquerello Carnaroli finished tableside in hammered copper',
    },
    {
      roman: 'IV',
      title: '45-Day Dry-Aged Prime Rib',
      detail: 'Carved tableside with Barolo reduction & roasted bone marrow',
    },
  ],
}

const MENU_ZONE_LABELS: Record<TastingMenuId, string> = {
  'seasonal-7': 'Main Hall & Window',
  'omakase-9': "Chef's Counter",
  'vault-grand': 'Private Vault',
}

const MENU_TARGET_ZONE: Record<TastingMenuId, ZoneId> = {
  'seasonal-7': 'main',
  'omakase-9': 'counter',
  'vault-grand': 'vault',
}

const PAIRING_SHORT_LABELS: Record<PairingOptionId, string> = {
  none: 'NO PAIRING',
  wine: 'SOMMELIER WINE',
  botanical: 'BOTANICAL ZERO-PROOF',
}

const PAIRING_SOMMELIER_NOTES: Record<PairingOptionId, string> = {
  none: 'Explore our 900-label Italian and Old World cellar by the glass or bottle with our head sommelier at the table.',
  wine: 'Five rare cellar pours spanning Franciacorta Riserva, single-vineyard Alto Adige whites, and library-vintage Barolo.',
  botanical:
    'House-crafted cold infusions, lacto-fermented stone fruits, smoked teas, and alpine hydrosols calibrated to each course.',
}

/**
 * Smoothly animates a numeric euro total over 260ms via rAF (honors prefers-reduced-motion).
 */
function useAnimatedPrice(target: number): number {
  const [displayed, setDisplayed] = useState(target)
  const currentRef = useRef(target)

  useEffect(() => {
    const startVal = currentRef.current
    if (startVal === target) return

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced) {
      currentRef.current = target
      const rafImmediate = window.requestAnimationFrame(() =>
        setDisplayed(target),
      )
      return () => window.cancelAnimationFrame(rafImmediate)
    }

    let rafId = 0
    const duration = 260
    const startTime = performance.now()

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const nextVal = Math.round(startVal + (target - startVal) * eased)
      currentRef.current = nextVal
      setDisplayed(nextVal)

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        currentRef.current = target
        setDisplayed(target)
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [target])

  return displayed
}

export function MenusDossierSection() {
  const { enter3DMode } = useBookingStore()
  const [activeMenuId, setActiveMenuId] = useState<TastingMenuId>('seasonal-7')
  const [activePairingId, setActivePairingId] =
    useState<PairingOptionId>('none')

  const activeIndex = TASTING_MENUS.findIndex((m) => m.id === activeMenuId)
  const activeMenu = TASTING_MENUS[activeIndex] ?? TASTING_MENUS[0]
  const activePairingIndex = Math.max(
    0,
    PAIRING_OPTIONS.findIndex((p) => p.id === activePairingId),
  )
  const activePairing = PAIRING_OPTIONS[activePairingIndex] ?? PAIRING_OPTIONS[0]

  const watermarkNum = `0${activeIndex + 1}`
  const courses = MENU_COURSES[activeMenu.id]
  const totalPerGuest = activeMenu.pricePerGuest + activePairing.pricePerGuest
  const animatedPrice = useAnimatedPrice(totalPerGuest)

  return (
    <section
      id="menus"
      aria-labelledby="menus-heading"
      className="relative border-t border-[#C8A26A]/15 px-5 py-24 sm:px-9 lg:py-32"
    >
      <div className="mx-auto max-w-6xl">
        {/* Editorial Section Header */}
        <Reveal>
          <div className="grid grid-cols-1 gap-8 border-b border-[#C8A26A]/15 pb-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono text-[10px] tracking-[0.28em] text-[#C8A26A]">
                01 · CULINARY EXPERIENCE
              </p>
              <h2
                id="menus-heading"
                className="mt-4 font-serif text-[48px] font-normal leading-[0.95] tracking-[0.02em] text-[#F4EFEA] sm:text-[66px]"
              >
                Tasting
                <span className="block italic text-[#D9C7B0]">Menus</span>
              </h2>
            </div>

            <div className="lg:col-span-5 lg:pb-1">
              <p className="text-[14px] leading-relaxed text-[#C9BEB0] sm:text-[15px]">
                Rooted in Northern Italian micro-seasons, open-hearth precision,
                and architectural restraint. Each progression is composed nightly
                from line-caught Mediterranean seafood, alpine botanicals, and
                rare cellar vintages.
              </p>
            </div>
          </div>
        </Reveal>

        {/* Asymmetric 12-Column Split Tasting Dossier */}
        <Reveal delayMs={100} className="mt-12 lg:mt-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column (5 cols): Hairline Vertical Menu Index */}
            <div
              role="tablist"
              aria-label="Tasting menu dossier index"
              className="flex flex-col border-t border-[#C8A26A]/15 lg:col-span-5"
            >
              {TASTING_MENUS.map((menu, idx) => {
                const isActive = menu.id === activeMenu.id
                const indexCode = `0${idx + 1}`

                return (
                  <button
                    key={menu.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveMenuId(menu.id)}
                    onFocus={() => setActiveMenuId(menu.id)}
                    className={`group relative flex w-full cursor-pointer flex-col border-b border-[#C8A26A]/15 py-7 pl-5 text-left transition-all duration-300 ease-out ${
                      isActive ? 'opacity-100' : 'opacity-55 hover:opacity-90'
                    }`}
                  >
                    {/* Crisp smoothly scaling vertical brass bar */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[2px] origin-center transition-all duration-350 ease-out ${
                        isActive
                          ? 'scale-y-100 bg-[#C8A26A] opacity-100'
                          : 'scale-y-0 bg-[#C8A26A]/45 opacity-0 group-hover:scale-y-50 group-hover:opacity-60'
                      }`}
                    />

                    <div
                      className={`transition-transform duration-300 ease-out ${
                        isActive ? 'translate-x-1.5' : 'translate-x-0'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-mono text-[10px] tracking-[0.22em] text-[#C8A26A]">
                          {indexCode} · {MENU_ZONE_LABELS[menu.id].toUpperCase()}
                        </span>
                        <span className="font-mono text-[13px] tracking-[0.06em] text-[#FFF1D6]">
                          €{menu.pricePerGuest}
                        </span>
                      </div>

                      <h3 className="mt-2 font-serif text-[28px] font-normal leading-tight text-[#F4EFEA] transition-colors duration-300 sm:text-[31px]">
                        {menu.name}
                      </h3>

                      <p className="mt-2 max-w-md text-[13px] leading-relaxed text-[#C9BEB0]/90">
                        {menu.description}
                      </p>
                    </div>
                  </button>
                )
              })}

              {/* Editorial Service Footnote */}
              <div className="mt-8 hidden space-y-2 border-l border-[#C8A26A]/20 pl-5 lg:block">
                <p className="font-mono text-[9px] tracking-[0.22em] text-[#C8A26A]/85">
                  DIETARY &amp; SEASONAL NOTE
                </p>
                <p className="text-[12px] leading-relaxed text-[#C9BEB0]/75">
                  All menus can be adapted for vegetarian or allergy
                  requirements with 24 hours&apos; notice inside your digital
                  reservation.
                </p>
              </div>
            </div>

            {/* Right Column (7 cols): Sharp Architectural Editorial Menu Sheet */}
            <div
              role="tabpanel"
              aria-label={activeMenu.name}
              className="relative overflow-hidden rounded-[2px] border border-[#C8A26A]/20 bg-[#13100E]/90 p-7 sm:p-9 lg:col-span-7 lg:p-11"
            >
              {/* Delicate Brushed-Brass Architectural Corner Brackets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-3.5 w-3.5 border-t border-l border-[#C8A26A]/65"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 h-3.5 w-3.5 border-t border-r border-[#C8A26A]/65"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-[#C8A26A]/65"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 h-3.5 w-3.5 border-r border-b border-[#C8A26A]/65"
              />

              {/* Giant Smoothly Gliding Watermark Numeral */}
              <span
                key={`wm-${watermarkNum}`}
                aria-hidden="true"
                className="animate-watermark-enter pointer-events-none absolute -top-6 right-5 select-none font-serif text-[11rem] leading-none font-normal text-[#C8A26A]/[0.035]"
              >
                {watermarkNum}
              </span>

              {/* Dossier Sheet Top Header (SmoothHeight handles responsive title wrapping) */}
              <SmoothHeight durationMs={320} className="relative z-10">
                <div className="flex flex-col justify-between gap-4 border-b border-[#C8A26A]/15 pb-6 sm:flex-row sm:items-end">
                  <div key={`title-${activeMenu.id}`} className="animate-dossier-enter">
                    <p className="font-mono text-[10px] tracking-[0.24em] text-[#C8A26A]">
                      DOSSIER {watermarkNum} ·{' '}
                      {MENU_ZONE_LABELS[activeMenu.id].toUpperCase()}
                    </p>
                    <h3 className="mt-2 font-serif text-[32px] font-normal leading-tight text-[#F4EFEA] sm:text-[38px]">
                      {activeMenu.name}
                    </h3>
                  </div>

                  <div className="shrink-0 sm:text-right">
                    <p className="font-mono text-[26px] leading-none font-medium tabular-nums tracking-[0.04em] text-[#FFF1D6]">
                      €{animatedPrice}
                    </p>
                    <p className="mt-1.5 font-mono text-[9px] tracking-[0.2em] text-[#C8A26A]/85 transition-opacity duration-250">
                      PER GUEST
                      {activePairing.pricePerGuest > 0 ? ' · WITH PAIRING' : ''}
                    </p>
                  </div>
                </div>
              </SmoothHeight>

              {/* Staggered Roman-Numeral Culinary Progression (SmoothHeight glides outer border & CTA) */}
              <SmoothHeight durationMs={380} className="relative z-10 mt-6">
                <div key={`courses-${activeMenu.id}`}>
                  <p className="font-mono text-[9px] tracking-[0.24em] text-[#C9BEB0]/65">
                    SEASONAL PROGRESSION
                  </p>

                  <ol className="mt-3 divide-y divide-[#C8A26A]/12 border-t border-b border-[#C8A26A]/12">
                    {courses.map((course, idx) => (
                      <li
                        key={course.roman}
                        style={{ animationDelay: `${idx * 45}ms` }}
                        className="animate-dossier-enter grid grid-cols-[2.25rem_1fr] items-baseline gap-3 py-4"
                      >
                        <span className="font-serif text-[20px] italic text-[#C8A26A]">
                          {course.roman}
                        </span>
                        <div>
                          <p className="font-serif text-[20px] font-medium leading-snug text-[#F4EFEA]">
                            {course.title}
                          </p>
                          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#C9BEB0]/85">
                            {course.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </SmoothHeight>

              {/* Integrated Interactive Pairing Calculator with Sliding Brass Pill */}
              <div className="relative z-10 mt-7">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] tracking-[0.24em] text-[#C8A26A]">
                    BEVERAGE PAIRING CALCULATOR
                  </span>
                  <span
                    key={`pairing-meta-${activePairingId}`}
                    className="animate-content-fade-slide font-mono text-[10px] tracking-[0.1em] text-[#C9BEB0]/80"
                  >
                    {activePairing.pricePerGuest === 0
                      ? 'BASE MENU'
                      : `+€${activePairing.pricePerGuest} / GUEST`}
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Beverage pairing selector"
                  className="relative mt-3 grid grid-cols-1 overflow-hidden border border-[#C8A26A]/22 bg-[#0E0C0B]/65 sm:grid-cols-3"
                >
                  {/* Physically gliding brushed-brass background pill on sm+ */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/3 bg-[#C8A26A] transition-transform duration-300 ease-out sm:block"
                    style={{
                      transform: `translateX(${activePairingIndex * 100}%)`,
                    }}
                  />

                  {PAIRING_OPTIONS.map((option, idx) => {
                    const selected = option.id === activePairingId
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setActivePairingId(option.id)}
                        className={`relative z-10 flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-3 py-2 text-center transition-colors duration-250 ease-out ${
                          idx > 0
                            ? 'border-t border-[#C8A26A]/18 sm:border-t-0 sm:border-l'
                            : ''
                        } ${
                          selected
                            ? 'bg-[#C8A26A] text-[#0E0C0B] sm:bg-transparent'
                            : 'text-[#C9BEB0] hover:bg-[#1E1916]/60 hover:text-[#F4EFEA]'
                        }`}
                      >
                        <span className="font-mono text-[9.5px] font-medium tracking-[0.14em]">
                          {PAIRING_SHORT_LABELS[option.id]}
                        </span>
                        <span
                          className={`font-mono text-[10px] transition-colors duration-250 ${
                            selected ? 'text-[#0E0C0B]/80' : 'text-[#C8A26A]'
                          }`}
                        >
                          {option.pricePerGuest === 0
                            ? '+€0'
                            : `+€${option.pricePerGuest}`}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* SmoothHeight on sommelier note smoothly shifts bottom CTA & outer border */}
                <SmoothHeight durationMs={280} className="mt-3.5">
                  <p
                    key={`note-${activePairingId}`}
                    className="animate-content-fade-slide font-serif text-[15px] italic leading-relaxed text-[#D8CEC2]/90"
                  >
                    {PAIRING_SOMMELIER_NOTES[activePairingId]}
                  </p>
                </SmoothHeight>
              </div>

              {/* Architectural Bottom CTA */}
              <div className="relative z-10 mt-7 flex flex-col items-stretch justify-between gap-4 border-t border-[#C8A26A]/15 pt-6 sm:flex-row sm:items-center">
                <span className="font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]/70">
                  NO PREPAYMENT · SETTLED AT THE TABLE
                </span>

                <button
                  type="button"
                  onClick={() =>
                    enter3DMode({
                      zone: MENU_TARGET_ZONE[activeMenu.id],
                      menuId: activeMenu.id,
                      pairingId: activePairingId,
                    })
                  }
                  className="flex min-h-11 cursor-pointer items-center justify-center gap-2.5 rounded-[2px] border border-[#C8A26A] bg-[#C8A26A] px-6 font-mono text-[10.5px] font-medium tracking-[0.18em] text-[#0E0C0B] transition-all duration-250 ease-out hover:bg-[#d8b47c]"
                >
                  <span>RESERVE THIS EXPERIENCE</span>
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
