import { BookmarkCheck, Calendar, Clock, Flame, Sun, Users } from 'lucide-react'
import { useId } from 'react'
import { PARTY_SIZES, TIME_SLOTS } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'

function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const year = Number(parts[0])
  const month = Number(parts[1]) - 1
  const day = Number(parts[2])
  const parsed = new Date(year, month, day)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed
    .toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    })
    .toUpperCase()
}

export function TopBar() {
  const dateInputId = useId()
  const {
    date,
    timeSlot,
    partySize,
    ambienceMode,
    userReservations,
    isMyBookingsOpen,
    setDate,
    setTimeSlot,
    setPartySize,
    setAmbienceMode,
    openMyBookings,
    resetView,
  } = useBookingStore()

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-7 sm:py-5">
      {/* Left: Editorial Brand Lockup */}
      <div className="pointer-events-auto flex flex-col">
        <button
          type="button"
          onClick={resetView}
          className="group cursor-pointer text-left transition-opacity hover:opacity-90"
          aria-label="VESPER — Reset dining hall view"
        >
          <h1 className="font-serif text-[26px] font-medium leading-none tracking-[0.28em] text-[#F4EFEA] sm:text-[30px]">
            VESPER
          </h1>
          <p className="mt-1.5 font-mono text-[10px] tracking-[0.24em] text-[#C8A26A]">
            ZAGREB · EST. 2026
          </p>
        </button>
      </div>

      {/* Center: Compact Glassmorphic Reservation Filter Bar */}
      <div
        role="group"
        aria-label="Reservation filters"
        className="pointer-events-auto order-3 mx-auto flex w-full max-w-fit flex-wrap items-center justify-center gap-2 rounded-full border border-[#C8A26A]/20 bg-[#14110F]/80 px-3 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-md xl:order-2 xl:mx-0 xl:w-auto xl:flex-nowrap xl:gap-3 xl:px-4"
      >
        {/* Date Control (single clean lucide icon + centered formatted label over native picker) */}
        <div className="relative flex min-h-7 items-center gap-2 rounded-full px-2 transition-colors hover:bg-[#2A2420]/70">
          <label
            htmlFor={dateInputId}
            className="pointer-events-none flex items-center gap-2 text-[#C8A26A]"
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap font-mono text-[11px] tracking-[0.1em] text-[#F4EFEA]">
              {formatDisplayDate(date)}
            </span>
          </label>
          <input
            id={dateInputId}
            type="date"
            aria-label="Reservation date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        <span
          className="hidden h-4 w-px bg-[#C8A26A]/20 sm:inline-block"
          aria-hidden="true"
        />

        {/* Party Size Selector */}
        <div
          role="group"
          aria-label="Number of guests"
          className="flex items-center gap-1"
        >
          <Users
            className="mr-1 h-3.5 w-3.5 text-[#C8A26A]/85"
            aria-hidden="true"
          />
          {PARTY_SIZES.map((size) => {
            const active = partySize === size
            return (
              <button
                key={size}
                type="button"
                aria-pressed={active}
                aria-label={`${size} guests`}
                onClick={() => setPartySize(size)}
                className={`min-h-7 min-w-7 cursor-pointer rounded-full px-2 font-mono text-[11px] transition-colors ${
                  active
                    ? 'bg-[#C8A26A] font-medium text-[#0E0C0B]'
                    : 'text-[#C9BEB0] hover:bg-[#2A2420] hover:text-[#F4EFEA]'
                }`}
              >
                {size}
              </button>
            )
          })}
        </div>

        <span
          className="hidden h-4 w-px bg-[#C8A26A]/20 sm:inline-block"
          aria-hidden="true"
        />

        {/* Time Slot Selector */}
        <div
          role="group"
          aria-label="Seating time"
          className="flex items-center gap-1"
        >
          <Clock
            className="mr-1 h-3.5 w-3.5 text-[#C8A26A]/85"
            aria-hidden="true"
          />
          {TIME_SLOTS.map((slot) => {
            const active = timeSlot === slot
            return (
              <button
                key={slot}
                type="button"
                aria-pressed={active}
                onClick={() => setTimeSlot(slot)}
                className={`min-h-7 cursor-pointer rounded-full px-2.5 font-mono text-[11px] tracking-[0.04em] transition-colors ${
                  active
                    ? 'border border-[#C8A26A]/65 bg-[#C8A26A]/20 text-[#FFF1D6]'
                    : 'border border-transparent text-[#C9BEB0] hover:bg-[#2A2420] hover:text-[#F4EFEA]'
                }`}
              >
                {slot}
              </button>
            )
          })}
        </div>
      </div>

      {/* Right: Saved Bookings Pill + Ambience Lighting Mode Switcher */}
      <div className="pointer-events-auto order-2 flex items-center gap-2 xl:order-3">
        {userReservations.length > 0 && (
          <button
            type="button"
            aria-expanded={isMyBookingsOpen}
            onClick={openMyBookings}
            className="flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C8A26A]/45 bg-[#1c1612]/88 px-3.5 font-mono text-[10px] font-medium tracking-[0.14em] text-[#FFF1D6] shadow-[0_12px_36px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors hover:border-[#C8A26A] hover:bg-[#C8A26A] hover:text-[#0E0C0B]"
          >
            <BookmarkCheck className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
            <span>BOOKINGS ({userReservations.length})</span>
          </button>
        )}

        <div
          role="group"
          aria-label="Room lighting ambience"
          className="flex items-center rounded-full border border-[#C8A26A]/20 bg-[#14110F]/80 p-1 shadow-[0_12px_36px_rgba(0,0,0,0.5)] backdrop-blur-md"
        >
          <button
            type="button"
            aria-pressed={ambienceMode === 'golden-hour'}
            onClick={() => setAmbienceMode('golden-hour')}
            className={`flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[10px] tracking-[0.14em] transition-colors ${
              ambienceMode === 'golden-hour'
                ? 'bg-[#C8A26A] font-medium text-[#0E0C0B]'
                : 'text-[#C9BEB0] hover:text-[#F4EFEA]'
            }`}
          >
            <Sun className="h-3 w-3" aria-hidden="true" />
            <span>GOLDEN HOUR</span>
          </button>

          <button
            type="button"
            aria-pressed={ambienceMode === 'candlelight'}
            onClick={() => setAmbienceMode('candlelight')}
            className={`flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[10px] tracking-[0.14em] transition-colors ${
              ambienceMode === 'candlelight'
                ? 'bg-[#FFAE52]/22 text-[#FFF1D6] ring-1 ring-[#FFAE52]/55'
                : 'text-[#C9BEB0] hover:text-[#F4EFEA]'
            }`}
          >
            <Flame className="h-3 w-3 text-[#FFAE52]" aria-hidden="true" />
            <span>CANDLELIGHT</span>
          </button>
        </div>
      </div>
    </header>
  )
}
