import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SmoothHeight } from './SmoothHeight.tsx'

interface DatePickerPopoverProps {
  value: string
  onChange: (isoDate: string) => void
}

const WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function parseIsoDate(iso: string): { year: number; month: number; day: number } {
  const parts = iso.split('-')
  if (parts.length === 3) {
    const year = Number(parts[0])
    const month = Number(parts[1]) - 1
    const day = Number(parts[2])
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      return { year, month, day }
    }
  }
  const now = new Date()
  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
  }
}

function formatTriggerDate(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate)
  const parsed = new Date(year, month, day)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed
    .toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    })
    .toUpperCase()
}

function getTodayAndTomorrow(): {
  todayIso: string
  tomorrowIso: string
  todayYear: number
  todayMonth: number
} {
  const now = new Date()
  const todayYear = now.getFullYear()
  const todayMonth = now.getMonth()
  const todayDay = now.getDate()
  const tomorrow = new Date(todayYear, todayMonth, todayDay + 1)
  return {
    todayIso: toIsoDate(todayYear, todayMonth, todayDay),
    tomorrowIso: toIsoDate(
      tomorrow.getFullYear(),
      tomorrow.getMonth(),
      tomorrow.getDate(),
    ),
    todayYear,
    todayMonth,
  }
}

export function DatePickerPopover({ value, onChange }: DatePickerPopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isRendered, setIsRendered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  const parsedValue = parseIsoDate(value)
  const [viewYear, setViewYear] = useState(parsedValue.year)
  const [viewMonth, setViewMonth] = useState(parsedValue.month)

  const { todayIso, tomorrowIso, todayYear, todayMonth } = getTodayAndTomorrow()

  // Smooth 200ms open & close animation without abrupt mount/unmount cut
  useEffect(() => {
    let raf1 = 0
    let raf2 = 0
    let timer: number | null = null

    if (isOpen) {
      raf1 = window.requestAnimationFrame(() => {
        setIsRendered(true)
        raf2 = window.requestAnimationFrame(() => {
          setIsVisible(true)
        })
      })
    } else {
      raf1 = window.requestAnimationFrame(() => {
        setIsVisible(false)
      })
      timer = window.setTimeout(() => {
        setIsRendered(false)
      }, 210)
    }

    return () => {
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
      if (timer !== null) {
        window.clearTimeout(timer)
      }
    }
  }, [isOpen])

  // Close on outside pointerdown or Escape (capture-phase so Escape only closes the popover)
  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [isOpen])

  const handleToggleOpen = () => {
    if (!isOpen) {
      const current = parseIsoDate(value)
      setViewYear(current.year)
      setViewMonth(current.month)
    }
    setIsOpen((prev) => !prev)
  }

  const canGoPrevMonth =
    viewYear > todayYear || (viewYear === todayYear && viewMonth > todayMonth)

  const stepMonth = (delta: -1 | 1) => {
    if (delta === -1 && !canGoPrevMonth) return
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
    })
  }, [viewYear, viewMonth])

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1)
    // Convert Sunday=0..Saturday=6 into Monday-first index 0..6
    const startOffset = (firstDay.getDay() + 6) % 7
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

    const cells: Array<{ iso: string; day: number } | null> = []
    for (let i = 0; i < startOffset; i++) {
      cells.push(null)
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toIsoDate(viewYear, viewMonth, d),
        day: d,
      })
    }
    return cells
  }, [viewYear, viewMonth])

  const handleSelectDate = (iso: string) => {
    onChange(iso)
    setIsOpen(false)
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Unmistakably clickable compact date trigger pill */}
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label="Select reservation date"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Change date"
        className={`flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 transition-colors ${
          isOpen
            ? 'border-[#C8A26A]/70 bg-[#C8A26A]/18'
            : 'border-[#C8A26A]/25 bg-[#C8A26A]/[0.07] hover:border-[#C8A26A]/60 hover:bg-[#C8A26A]/15'
        }`}
      >
        <Calendar
          className="h-3.5 w-3.5 shrink-0 text-[#C8A26A]"
          aria-hidden="true"
        />
        <span className="whitespace-nowrap font-mono text-[11px] tracking-[0.1em] text-[#F4EFEA]">
          {formatTriggerDate(value)}
        </span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 text-[#C8A26A]/85 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Custom VESPER Glassmorphic Calendar Popover (Smooth 200ms Scale+Slide, Viewport-Safe on Mobile) */}
      {isRendered && (
        <div
          role="dialog"
          aria-label="Choose reservation date"
          aria-hidden={!isVisible}
          className={`z-50 w-[268px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#C8A26A]/25 bg-[#14110F]/95 p-3.5 shadow-2xl backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] max-md:fixed max-md:top-[56px] max-md:left-1/2 max-md:origin-top max-md:-translate-x-1/2 md:absolute md:top-[calc(100%+10px)] md:left-0 md:origin-top-left ${
            isVisible
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none -translate-y-1.5 scale-[0.97] opacity-0'
          }`}
        >
          {/* Month / Year Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              disabled={!canGoPrevMonth}
              aria-label="Previous month"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/20 text-[#C9BEB0] transition-all duration-250 ease-out hover:border-[#C8A26A]/55 hover:bg-[#2A2420] hover:text-[#FFF1D6] disabled:pointer-events-none disabled:opacity-25"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span
              key={`month-title-${viewYear}-${viewMonth}`}
              className="animate-content-fade-slide font-serif text-[19px] font-medium tracking-[0.04em] text-[#F4EFEA]"
            >
              {monthLabel}
            </span>

            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/20 text-[#C9BEB0] transition-all duration-250 ease-out hover:border-[#C8A26A]/55 hover:bg-[#2A2420] hover:text-[#FFF1D6]"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Quick Presets: TODAY / TOMORROW */}
          <div className="mb-3 grid grid-cols-2 gap-1.5 border-b border-[#C8A26A]/15 pb-3">
            {[
              { label: 'TODAY', iso: todayIso },
              { label: 'TOMORROW', iso: tomorrowIso },
            ].map((preset) => {
              const active = value === preset.iso
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleSelectDate(preset.iso)}
                  className={`badge-pill w-full cursor-pointer font-mono text-[9px] transition-all duration-250 ease-out ${
                    active
                      ? 'bg-[#C8A26A] font-medium text-[#0E0C0B]'
                      : 'border border-[#C8A26A]/25 bg-[#1D1714] text-[#D8CEC2] hover:border-[#C8A26A]/60 hover:text-[#FFF1D6]'
                  }`}
                >
                  <span className="badge-pill-text">{preset.label}</span>
                </button>
              )
            })}
          </div>

          {/* Weekday Labels */}
          <div className="mb-1.5 grid grid-cols-7 text-center font-mono text-[9px] tracking-[0.12em] text-[#C9BEB0]/60">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          {/* Calendar Day Grid wrapped in SmoothHeight for 5-row <-> 6-row months */}
          <SmoothHeight
            durationMs={240}
            className="-mx-1.5"
            innerClassName="px-1.5 py-0.5"
          >
            <div
              key={`month-grid-${viewYear}-${viewMonth}`}
              className="animate-content-fade-slide grid grid-cols-7 gap-1"
            >
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <span key={`empty-${idx}`} className="h-8" />
                }

                const isPast = cell.iso < todayIso
                const isSelected = cell.iso === value
                const isToday = cell.iso === todayIso

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={isPast}
                    aria-label={cell.iso}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectDate(cell.iso)}
                    className={`flex h-8 w-full items-center justify-center rounded-full font-mono text-[11px] transition-colors ${
                      isPast
                        ? 'pointer-events-none text-[#C9BEB0] opacity-25'
                        : isSelected
                          ? 'cursor-pointer bg-[#C8A26A] font-medium text-[#0E0C0B] shadow-[0_0_14px_rgba(200,162,106,0.35)]'
                          : isToday
                            ? 'cursor-pointer text-[#FFF1D6] ring-1 ring-[#C8A26A]/65 hover:bg-[#2A2420]'
                            : 'cursor-pointer text-[#F4EFEA] hover:bg-[#2A2420] hover:text-[#FFF1D6]'
                    }`}
                  >
                    {cell.day}
                  </button>
                )
              })}
            </div>
          </SmoothHeight>
        </div>
      )}
    </div>
  )
}
