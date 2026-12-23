import { BookmarkCheck, Clock, Flame, Sun, Users } from 'lucide-react'
import { GUEST_FILTER_OPTIONS, TIME_SLOTS } from '../data/tables.ts'
import { useViewportMode } from '../hooks/useViewportMode.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import { AudioToggleButton } from './AudioToggleButton.tsx'
import { DatePickerPopover } from './DatePickerPopover.tsx'

export function TopBar() {
  const {
    date,
    timeSlot,
    partySize,
    ambienceMode,
    heroTransition,
    is3DActive,
    userReservations,
    isMyBookingsOpen,
    setDate,
    setTimeSlot,
    setPartySize,
    setAmbienceMode,
    toggleAmbienceMode,
    openMyBookings,
    resetView,
  } = useBookingStore()

  const { isMobile } = useViewportMode()

  // Smooth HUD entrance as scroll reaches the 3D dining room (heroTransition: 0.76 -> 0.96)
  const hudReveal = is3DActive
    ? 1
    : Math.max(0, Math.min(1, (heroTransition - 0.76) / 0.2))
  const hudInteractive = hudReveal > 0.35
  const pointerClass = hudInteractive
    ? 'pointer-events-auto'
    : 'pointer-events-none'

  // === COMPACT 2-ROW MOBILE HUD (< 768px) ===
  if (isMobile) {
    return (
      <header
        aria-hidden={!hudInteractive}
        style={{
          opacity: hudReveal,
          transform: `translateY(${(1 - hudReveal) * -14}px)`,
        }}
        className="pointer-events-none absolute inset-x-0 top-0 z-40 flex flex-col gap-2 px-3 pt-3 pb-2 transition-opacity duration-200"
      >
        {/* Row 1: VESPER wordmark + DatePicker + Audio + Bookings */}
        <div className={`flex items-center justify-between gap-2 ${pointerClass}`}>
          <button
            type="button"
            onClick={resetView}
            className="shrink-0 cursor-pointer text-left transition-opacity hover:opacity-90"
            aria-label="VESPER — Reset dining hall view"
          >
            <span className="block font-serif text-[21px] font-medium leading-none tracking-[0.24em] text-[#F4EFEA]">
              VESPER
            </span>
            <p className="mt-1 font-mono text-[8.5px] tracking-[0.2em] text-[#C8A26A]">
              MILAN · EST. 2026
            </p>
          </button>

          <div className="flex items-center gap-1.5">
            <DatePickerPopover value={date} onChange={setDate} />
            <AudioToggleButton compact />
            {userReservations.length > 0 && (
              <button
                type="button"
                aria-expanded={isMyBookingsOpen}
                aria-label={`View my bookings (${userReservations.length})`}
                onClick={openMyBookings}
                className="flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-[#C8A26A]/45 bg-[#1c1612]/90 px-2.5 font-mono text-[10px] font-medium text-[#FFF1D6] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-colors hover:border-[#C8A26A] hover:bg-[#C8A26A] hover:text-[#0E0C0B]"
              >
                <BookmarkCheck
                  className="h-3.5 w-3.5 text-[#C8A26A]"
                  aria-hidden="true"
                />
                <span>{userReservations.length}</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Single horizontally scrollable glass bar (Guests + Time Slots + Compact Ambience Toggle) */}
        <div
          role="group"
          aria-label="Reservation filters"
          className={`no-scrollbar flex w-full items-center gap-2 overflow-x-auto rounded-full border border-[#C8A26A]/20 bg-[#14110F]/84 px-2.5 py-1.5 shadow-[0_10px_32px_rgba(0,0,0,0.55)] backdrop-blur-md ${pointerClass}`}
        >
          {/* Guests */}
          <div
            role="group"
            aria-label="Number of guests"
            className="flex shrink-0 items-center gap-0.5"
          >
            <Users
              className="mr-1 h-3.5 w-3.5 shrink-0 text-[#C8A26A]/85"
              aria-hidden="true"
            />
            {GUEST_FILTER_OPTIONS.map((size) => {
              const active = partySize === size
              const label = size === 'all' ? 'ALL' : String(size)
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  aria-label={size === 'all' ? 'All table sizes' : `${size} guests`}
                  onClick={() => setPartySize(size)}
                  className={`min-h-7 min-w-7 shrink-0 cursor-pointer rounded-full px-2 font-mono text-[10.5px] transition-all duration-200 ${
                    active
                      ? 'bg-[#C8A26A] font-medium text-[#0E0C0B]'
                      : 'text-[#C9BEB0] hover:bg-[#2A2420] hover:text-[#F4EFEA]'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <span className="h-4 w-px shrink-0 bg-[#C8A26A]/20" aria-hidden="true" />

          {/* Time slots */}
          <div
            role="group"
            aria-label="Seating time"
            className="flex shrink-0 items-center gap-0.5"
          >
            <Clock
              className="mr-1 h-3.5 w-3.5 shrink-0 text-[#C8A26A]/85"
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
                  className={`min-h-7 shrink-0 cursor-pointer rounded-full px-2 font-mono text-[10.5px] tracking-[0.03em] transition-all duration-200 ${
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

          <span className="h-4 w-px shrink-0 bg-[#C8A26A]/20" aria-hidden="true" />

          {/* Compact Ambience Toggle */}
          <button
            type="button"
            onClick={toggleAmbienceMode}
            aria-label={
              ambienceMode === 'candlelight'
                ? 'Switch to Golden Hour lighting'
                : 'Switch to Candlelight lighting'
            }
            className={`flex min-h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 font-mono text-[9.5px] tracking-[0.12em] transition-colors ${
              ambienceMode === 'golden-hour'
                ? 'bg-[#C8A26A] font-medium text-[#0E0C0B]'
                : 'bg-[#FFAE52]/20 text-[#FFF1D6] ring-1 ring-[#FFAE52]/50'
            }`}
          >
            {ambienceMode === 'golden-hour' ? (
              <Sun className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Flame className="h-3 w-3 text-[#FFAE52]" aria-hidden="true" />
            )}
            <span>{ambienceMode === 'golden-hour' ? 'GOLDEN' : 'CANDLE'}</span>
          </button>
        </div>
      </header>
    )
  }

  // === DESKTOP & TABLET HUD (>= 768px) ===
  return (
    <header
      aria-hidden={!hudInteractive}
      style={{
        opacity: hudReveal,
        transform: `translateY(${(1 - hudReveal) * -14}px)`,
      }}
      className="pointer-events-none absolute inset-x-0 top-0 z-40 flex flex-wrap items-start justify-between gap-3 px-4 py-4 transition-opacity duration-200 sm:px-7 sm:py-5"
    >
      {/* Left: Editorial Brand Lockup */}
      <div className={`flex flex-col ${pointerClass}`}>
        <button
          type="button"
          onClick={resetView}
          className="group cursor-pointer text-left transition-opacity hover:opacity-90"
          aria-label="VESPER — Reset dining hall view"
        >
          <span className="block font-serif text-[26px] font-medium leading-none tracking-[0.28em] text-[#F4EFEA] sm:text-[30px]">
            VESPER
          </span>
          <p className="mt-1.5 font-mono text-[10px] tracking-[0.24em] text-[#C8A26A]">
            MILAN · EST. 2026
          </p>
        </button>
      </div>

      {/* Center: Compact Glassmorphic Reservation Filter Bar */}
      <div
        role="group"
        aria-label="Reservation filters"
        className={`order-3 mx-auto flex w-full max-w-fit flex-wrap items-center justify-center gap-2 rounded-full border border-[#C8A26A]/20 bg-[#14110F]/80 px-3 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-md xl:order-2 xl:mx-0 xl:w-auto xl:flex-nowrap xl:gap-3 xl:px-4 ${pointerClass}`}
      >
        {/* Custom VESPER Date Picker Pill + Dropdown Calendar */}
        <DatePickerPopover value={date} onChange={setDate} />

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
          {GUEST_FILTER_OPTIONS.map((size) => {
            const active = partySize === size
            const label = size === 'all' ? 'ALL' : String(size)
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                aria-label={size === 'all' ? 'All table sizes' : `${size} guests`}
                onClick={() => setPartySize(size)}
                className={`min-h-7 min-w-7 cursor-pointer rounded-full px-2 font-mono text-[11px] transition-all duration-250 ease-out ${
                  active
                    ? 'bg-[#C8A26A] font-medium text-[#0E0C0B]'
                    : 'text-[#C9BEB0] hover:bg-[#2A2420] hover:text-[#F4EFEA]'
                }`}
              >
                {label}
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
                className={`min-h-7 cursor-pointer rounded-full px-2.5 font-mono text-[11px] tracking-[0.04em] transition-all duration-250 ease-out ${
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

      {/* Right: Audio Toggle + Saved Bookings Pill + Ambience Lighting Mode Switcher */}
      <div className={`order-2 flex items-center gap-2 xl:order-3 ${pointerClass}`}>
        <AudioToggleButton compact />

        {userReservations.length > 0 && (
          <button
            type="button"
            aria-expanded={isMyBookingsOpen}
            onClick={openMyBookings}
            className="flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C8A26A]/45 bg-[#1c1612]/88 px-3.5 font-mono text-[10px] font-medium tracking-[0.14em] text-[#FFF1D6] shadow-[0_12px_36px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors hover:border-[#C8A26A] hover:bg-[#C8A26A] hover:text-[#0E0C0B]"
          >
            <BookmarkCheck
              className="h-3.5 w-3.5 text-[#C8A26A]"
              aria-hidden="true"
            />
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
            className={`flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[10px] tracking-[0.14em] transition-all duration-250 ease-out ${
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
            className={`flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[10px] tracking-[0.14em] transition-all duration-250 ease-out ${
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
