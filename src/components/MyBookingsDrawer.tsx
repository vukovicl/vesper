import { Crosshair, QrCode, Trash2, X } from 'lucide-react'
import { useEffect } from 'react'
import { ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'

function formatBookingDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(d.getTime())) return isoDate
  return d
    .toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
    })
    .toUpperCase()
}

export function MyBookingsDrawer() {
  const {
    isMyBookingsOpen,
    userReservations,
    closeMyBookings,
    viewReservationPass,
    focusReservationIn3D,
    cancelReservation,
  } = useBookingStore()

  useEffect(() => {
    if (!isMyBookingsOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeMyBookings()
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [isMyBookingsOpen, closeMyBookings])

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="My saved reservations"
      aria-hidden={!isMyBookingsOpen}
      className={`fixed inset-y-0 right-0 z-40 flex w-full max-w-[440px] flex-col border-l border-[#C8A26A]/22 bg-[#120F0E]/95 shadow-[-24px_0_72px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-transform duration-300 ease-out ${
        isMyBookingsOpen
          ? 'pointer-events-auto translate-x-0'
          : 'pointer-events-none translate-x-full'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-[#C8A26A]/20 px-6 py-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#C8A26A]">
            VESPER CONCIERGE
          </p>
          <h2 className="mt-1 font-serif text-[28px] font-medium leading-tight tracking-[0.04em] text-[#F4EFEA]">
            My Bookings{' '}
            <span className="font-mono text-[13px] font-normal text-[#C8A26A]">
              ({userReservations.length})
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={closeMyBookings}
          aria-label="Close my bookings"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/20 text-[#C9BEB0] transition-colors hover:bg-[#2A2420] hover:text-[#F4EFEA]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Reservations List */}
      <div className="flex-1 space-y-3.5 overflow-y-auto px-6 py-5">
        {userReservations.length === 0 ? (
          <div className="rounded-2xl border border-[#C8A26A]/18 bg-[#181412]/70 p-6 text-center">
            <p className="font-serif text-[20px] text-[#F4EFEA]">
              No active reservations
            </p>
            <p className="mt-1.5 text-[12px] text-[#C9BEB0]/80">
              Select an available table on the 3D floor plan to reserve your evening.
            </p>
          </div>
        ) : (
          userReservations.map((res) => (
            <article
              key={res.id}
              className="rounded-2xl border border-[#C8A26A]/22 bg-[#181412]/80 p-4 transition-colors hover:border-[#C8A26A]/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] font-medium tracking-[0.16em] text-[#C8A26A]">
                    {res.code}
                  </span>
                  <h3 className="mt-0.5 font-serif text-[21px] font-medium leading-tight text-[#F4EFEA]">
                    {res.tableId}{' '}
                    <span className="font-normal text-[#C9BEB0]">
                      · {ZONE_DISPLAY_NAMES[res.zone]}
                    </span>
                  </h3>
                </div>
                <span className="rounded-full border border-[#C8A26A]/30 bg-[#2A2420]/75 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-[#FFF1D6]">
                  {res.timeSlot}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] tracking-[0.1em] text-[#C9BEB0]">
                <span>{formatBookingDate(res.date)}</span>
                <span>·</span>
                <span>{res.partySize} GUESTS</span>
                <span>·</span>
                <span className="text-[#F4EFEA]">{res.guestName}</span>
              </div>

              <p className="mt-2 text-[12px] text-[#D8CEC2]">
                {res.menuName}
                {res.pairingPricePerGuest > 0 ? ` + ${res.pairingName}` : ''}
                <span className="ml-2 font-mono text-[11px] text-[#C8A26A]">
                  (€{res.totalEstimate})
                </span>
              </p>

              {/* Card Actions */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#C8A26A]/15 pt-3">
                <button
                  type="button"
                  onClick={() => viewReservationPass(res.id)}
                  className="flex min-h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#C8A26A]/45 bg-[#2A2420]/75 px-3 font-mono text-[10px] tracking-[0.12em] text-[#FFF1D6] transition-colors hover:border-[#C8A26A] hover:bg-[#382e28]"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
                  <span>DIGITAL PASS</span>
                </button>

                <button
                  type="button"
                  onClick={() => focusReservationIn3D(res)}
                  className="flex min-h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#C8A26A]/25 bg-[#1d1714] px-3 font-mono text-[10px] tracking-[0.12em] text-[#C9BEB0] transition-colors hover:border-[#C8A26A]/50 hover:text-[#F4EFEA]"
                >
                  <Crosshair className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
                  <span>FOCUS IN 3D</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => cancelReservation(res.id)}
                className="mt-2 flex min-h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-transparent px-3 font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]/75 transition-colors hover:border-[#e07a5f]/35 hover:bg-[#2a1714]/70 hover:text-[#ffd6cc]"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>CANCEL RESERVATION</span>
              </button>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
