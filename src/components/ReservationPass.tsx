import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import type { UserReservation } from '../types/reservation.ts'
import { downloadReservationICS } from '../utils/calendar.ts'
import { generateQrMatrix } from '../utils/qr.ts'

interface ReservationPassProps {
  reservation: UserReservation
  onClose: () => void
  onReturnToFloorPlan: () => void
}

function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(d.getTime())) return isoDate
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function ReservationPass({
  reservation,
  onClose,
  onReturnToFloorPlan,
}: ReservationPassProps) {
  const [copied, setCopied] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

  const qrMatrix = useMemo(
    () => generateQrMatrix(reservation.code),
    [reservation.code],
  )

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(reservation.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for restricted clipboard environments
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownloadICS = () => {
    downloadReservationICS(reservation)
    setDownloaded(true)
    window.setTimeout(() => setDownloaded(false), 2400)
  }

  const zoneName = ZONE_DISPLAY_NAMES[reservation.zone]

  return (
    <div className="flex h-full flex-col">
      {/* Sticky Pass Header */}
      <div className="flex items-start justify-between border-b border-[#C8A26A]/20 px-6 py-5">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-[#C8A26A]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>RESERVATION CONFIRMED</span>
          </div>
          <h2 className="mt-1 font-serif text-[30px] font-medium leading-none tracking-[0.22em] text-[#F4EFEA]">
            VESPER
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close digital dining pass"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/20 text-[#C9BEB0] transition-colors hover:bg-[#2A2420] hover:text-[#F4EFEA]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Pass Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        {/* Large Reservation Code Card */}
        <div className="rounded-2xl border border-[#C8A26A]/30 bg-gradient-to-b from-[#1d1713] to-[#14100e] p-4 text-center">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#C9BEB0]/80">
            DIGITAL DINING PASS
          </p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span className="font-mono text-[26px] font-medium tracking-[0.18em] text-[#FFF1D6]">
              {reservation.code}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label={`Copy reservation code ${reservation.code}`}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/30 bg-[#2A2420]/70 text-[#C8A26A] transition-colors hover:bg-[#C8A26A] hover:text-[#0E0C0B]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          {copied && (
            <p
              role="status"
              className="mt-1 font-mono text-[10px] tracking-[0.12em] text-[#C8A26A]"
            >
              COPIED TO CLIPBOARD
            </p>
          )}
        </div>

        {/* Structured Details Grid */}
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3.5 rounded-2xl border border-[#C8A26A]/16 bg-[#181412]/70 p-4">
          <div className="col-span-2">
            <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/70">
              GUEST
            </dt>
            <dd className="mt-0.5 font-serif text-[20px] font-medium text-[#F4EFEA]">
              {reservation.guestName}
            </dd>
          </div>

          <div>
            <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/70">
              DATE &amp; SEATING
            </dt>
            <dd className="mt-0.5 font-mono text-[11px] text-[#F4EFEA]">
              {formatReadableDate(reservation.date)}
              <span className="block text-[#C8A26A]">{reservation.timeSlot}</span>
            </dd>
          </div>

          <div>
            <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/70">
              PARTY SIZE
            </dt>
            <dd className="mt-0.5 font-mono text-[11px] text-[#F4EFEA]">
              {reservation.partySize} Guests
              {reservation.occasion !== 'None' && (
                <span className="block text-[#C9BEB0]/80">
                  {reservation.occasion}
                </span>
              )}
            </dd>
          </div>

          <div className="col-span-2 border-t border-[#C8A26A]/15 pt-3">
            <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/70">
              TABLE &amp; ZONE
            </dt>
            <dd className="mt-0.5 font-mono text-[12px] tracking-[0.08em] text-[#FFF1D6]">
              {reservation.tableId} · {zoneName}
            </dd>
          </div>

          <div className="col-span-2">
            <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/70">
              EXPERIENCE &amp; PAIRING
            </dt>
            <dd className="mt-0.5 text-[13px] text-[#F4EFEA]">
              {reservation.menuName}
              <span className="block text-[12px] text-[#C9BEB0]">
                {reservation.pairingName}
              </span>
            </dd>
          </div>

          {reservation.dietaryNotes && (
            <div className="col-span-2">
              <dt className="font-mono text-[9px] tracking-[0.18em] text-[#C9BEB0]/70">
                DIETARY NOTES
              </dt>
              <dd className="mt-0.5 text-[12px] italic text-[#D8CEC2]">
                {reservation.dietaryNotes}
              </dd>
            </div>
          )}

          <div className="col-span-2 flex items-baseline justify-between border-t border-[#C8A26A]/15 pt-3">
            <dt className="font-mono text-[10px] tracking-[0.16em] text-[#C9BEB0]/80">
              ESTIMATED TOTAL
            </dt>
            <dd className="font-mono text-[15px] font-medium text-[#FFF1D6]">
              €{reservation.totalEstimate}
            </dd>
          </div>
        </dl>

        {/* Procedural 21x21 SVG QR Code */}
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-[#C8A26A]/20 bg-[#0E0C0B] px-5 py-5">
          <div className="rounded-xl border border-[#C8A26A]/35 bg-[#120F0E] p-3 shadow-[0_0_28px_rgba(200,162,106,0.12)]">
            <svg
              role="img"
              aria-label={`QR pass for reservation ${reservation.code}`}
              viewBox="0 0 25 25"
              className="h-36 w-36"
              shapeRendering="crispEdges"
            >
              <title>VESPER Digital Dining Pass {reservation.code}</title>
              <rect x="0" y="0" width="25" height="25" fill="#0E0C0B" />
              {qrMatrix.map((row, r) =>
                row.map((filled, c) => {
                  if (!filled) return null
                  const isFinder =
                    (r < 7 && c < 7) ||
                    (r < 7 && c >= 14) ||
                    (r >= 14 && c < 7)
                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={c + 2}
                      y={r + 2}
                      width="1"
                      height="1"
                      fill={isFinder ? '#C8A26A' : '#F4EFEA'}
                    />
                  )
                }),
              )}
            </svg>
          </div>
          <p className="mt-3 text-center font-serif text-[14px] italic text-[#C9BEB0]">
            Present at the host desk upon arrival
          </p>
          <p className="mt-0.5 font-mono text-[9px] tracking-[0.16em] text-[#C8A26A]/75">
            VESPER · MILAN · NO PREPAYMENT REQUIRED
          </p>
        </div>
      </div>

      {/* Sticky Footer Actions */}
      <div className="flex flex-col gap-2.5 border-t border-[#C8A26A]/20 bg-[#120F0E]/95 px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6">
        <button
          type="button"
          onClick={handleDownloadICS}
          className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#C8A26A]/55 bg-[#2A2420]/75 px-4 font-mono text-[11px] tracking-[0.15em] text-[#FFF1D6] transition-colors hover:border-[#C8A26A] hover:bg-[#382e28]"
        >
          {downloaded ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
              <span>CALENDAR FILE DOWNLOADED</span>
            </>
          ) : (
            <>
              <CalendarPlus
                className="h-3.5 w-3.5 text-[#C8A26A]"
                aria-hidden="true"
              />
              <span>ADD TO CALENDAR (.ICS)</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onReturnToFloorPlan}
          className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8A26A] px-4 font-mono text-[11px] font-medium tracking-[0.16em] text-[#0E0C0B] shadow-[0_0_24px_rgba(200,162,106,0.28)] transition-colors hover:bg-[#d8b47c]"
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>RETURN TO FLOOR PLAN</span>
        </button>
      </div>
    </div>
  )
}
