import { Loader2, Sparkles, Wine, X } from 'lucide-react'
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import {
  getDefaultMenuIdForZone,
  OCCASION_OPTIONS,
  PAIRING_OPTIONS,
  TASTING_MENUS,
} from '../data/menus.ts'
import { TABLES, ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import type {
  OccasionOption,
  PairingOptionId,
  PartySize,
  RestaurantTable,
  TastingMenuId,
  TimeSlot,
  UserReservation,
} from '../types/reservation.ts'
import { ReservationPass } from './ReservationPass.tsx'

function formatHeaderDate(isoDate: string): string {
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

function generateReservationCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    const num = Math.floor(1000 + Math.random() * 9000)
    const candidate = `VSP-${num}`
    if (!existingCodes.has(candidate)) {
      return candidate
    }
  }
  return `VSP-${String(Date.now()).slice(-4)}`
}

interface BookingFormProps {
  table: RestaurantTable
  date: string
  timeSlot: TimeSlot
  partySize: PartySize
  existingCodes: Set<string>
  onClose: () => void
  onConfirm: (reservation: UserReservation) => void
}

function BookingForm({
  table,
  date,
  timeSlot,
  partySize,
  existingCodes,
  onClose,
  onConfirm,
}: BookingFormProps) {
  const titleId = useId()
  const nameId = useId()
  const emailId = useId()
  const phoneId = useId()
  const notesId = useId()
  const errorId = useId()

  const [menuId, setMenuId] = useState<TastingMenuId>(() =>
    getDefaultMenuIdForZone(table.zone),
  )
  const [pairingId, setPairingId] = useState<PairingOptionId>('none')
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [occasion, setOccasion] = useState<OccasionOption>('None')
  const [dietaryNotes, setDietaryNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const submitTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current)
      }
    }
  }, [])

  const selectedMenu =
    TASTING_MENUS.find((m) => m.id === menuId) ?? TASTING_MENUS[0]
  const selectedPairing =
    PAIRING_OPTIONS.find((p) => p.id === pairingId) ?? PAIRING_OPTIONS[0]

  const menuSubtotal = selectedMenu.pricePerGuest * partySize
  const pairingSubtotal = selectedPairing.pricePerGuest * partySize
  const totalEstimate = menuSubtotal + pairingSubtotal
  const zoneTitle = ZONE_DISPLAY_NAMES[table.zone]

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (submitting) return

    const trimmedName = guestName.trim()
    const trimmedEmail = guestEmail.trim()

    if (trimmedName.length < 2) {
      setFormError('Please enter your full name to secure the reservation.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address for your digital pass.')
      return
    }

    setFormError(null)
    setSubmitting(true)

    submitTimerRef.current = window.setTimeout(() => {
      const code = generateReservationCode(existingCodes)
      const reservation: UserReservation = {
        id: `${code}-${Date.now()}`,
        code,
        tableId: table.id,
        tableLabel: table.label,
        zone: table.zone,
        date,
        timeSlot,
        partySize,
        menuId: selectedMenu.id,
        menuName: selectedMenu.name,
        menuPricePerGuest: selectedMenu.pricePerGuest,
        pairingId: selectedPairing.id,
        pairingName: selectedPairing.name,
        pairingPricePerGuest: selectedPairing.pricePerGuest,
        totalEstimate,
        guestName: trimmedName,
        guestEmail: trimmedEmail,
        guestPhone: guestPhone.trim() || undefined,
        occasion,
        dietaryNotes: dietaryNotes.trim() || undefined,
        createdAt: new Date().toISOString(),
      }
      setSubmitting(false)
      onConfirm(reservation)
    }, 450)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex h-full flex-col"
      aria-labelledby={titleId}
    >
      {/* 1. Sticky Selection Summary Header */}
      <div className="border-b border-[#C8A26A]/20 px-6 py-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#C8A26A]">
              RESERVE TABLE
            </p>
            <h2
              id={titleId}
              className="mt-1 font-serif text-[28px] font-medium leading-tight tracking-[0.04em] text-[#F4EFEA]"
            >
              {table.id}{' '}
              <span className="font-normal text-[#C9BEB0]">· {zoneTitle}</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking drawer"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/20 text-[#C9BEB0] transition-colors hover:bg-[#2A2420] hover:text-[#F4EFEA]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-[#FFF1D6]">
          <span className="rounded-full border border-[#C8A26A]/30 bg-[#2A2420]/75 px-3 py-1">
            {formatHeaderDate(date)}
          </span>
          <span className="rounded-full border border-[#C8A26A]/30 bg-[#2A2420]/75 px-3 py-1">
            {timeSlot}
          </span>
          <span className="rounded-full border border-[#C8A26A]/30 bg-[#2A2420]/75 px-3 py-1">
            {partySize} GUESTS
          </span>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        {/* 2. Experience & Pairing */}
        <section aria-label="Tasting menu and pairing">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-[10px] tracking-[0.2em] text-[#C8A26A]">
              01 · TASTING EXPERIENCE
            </h3>
            <span className="font-mono text-[10px] text-[#C9BEB0]/75">
              PER GUEST
            </span>
          </div>

          <div className="mt-3 space-y-2.5" role="radiogroup" aria-label="Tasting menu">
            {TASTING_MENUS.map((menu) => {
              const selected = menu.id === menuId
              const isRecommended = menu.recommendedZones.includes(table.zone)
              return (
                <button
                  key={menu.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMenuId(menu.id)}
                  className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#C8A26A] bg-[#261f1a] shadow-[0_0_24px_rgba(200,162,106,0.14)]'
                      : 'border-[#C8A26A]/18 bg-[#181412]/70 hover:border-[#C8A26A]/40 hover:bg-[#1f1a16]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-[18px] font-medium text-[#F4EFEA]">
                          {menu.name}
                        </span>
                        {isRecommended && (
                          <span className="rounded-full border border-[#C8A26A]/45 bg-[#C8A26A]/15 px-2 py-0.5 font-mono text-[8px] tracking-[0.14em] text-[#FFF1D6]">
                            RECOMMENDED
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#C9BEB0]/85">
                        {menu.description}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[12px] font-medium text-[#C8A26A]">
                      €{menu.pricePerGuest}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Beverage Pairing Pills */}
          <div className="mt-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-[#C9BEB0]">
              <Wine className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
              <span>BEVERAGE PAIRING (OPTIONAL)</span>
            </div>
            <div
              className="mt-2.5 grid grid-cols-1 gap-2"
              role="radiogroup"
              aria-label="Beverage pairing"
            >
              {PAIRING_OPTIONS.map((option) => {
                const selected = option.id === pairingId
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPairingId(option.id)}
                    className={`flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left transition-colors ${
                      selected
                        ? 'border-[#C8A26A] bg-[#C8A26A]/16 text-[#FFF1D6]'
                        : 'border-[#C8A26A]/16 bg-[#181412]/60 text-[#C9BEB0] hover:border-[#C8A26A]/35 hover:text-[#F4EFEA]'
                    }`}
                  >
                    <div>
                      <span className="block text-[12px] font-medium">
                        {option.name}
                      </span>
                      <span className="block text-[11px] text-[#C9BEB0]/75">
                        {option.subtitle}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[#C8A26A]">
                      {option.pricePerGuest === 0
                        ? '€0'
                        : `+€${option.pricePerGuest}`}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Live Price Breakdown */}
          <div className="mt-4 rounded-xl border border-[#C8A26A]/20 bg-[#181412]/90 p-3.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-[#C9BEB0]">
              <span>
                {selectedMenu.name} (€{selectedMenu.pricePerGuest} × {partySize})
              </span>
              <span className="text-[#F4EFEA]">€{menuSubtotal}</span>
            </div>
            {pairingSubtotal > 0 && (
              <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[#C9BEB0]">
                <span>
                  {selectedPairing.name} (€{selectedPairing.pricePerGuest} ×{' '}
                  {partySize})
                </span>
                <span className="text-[#F4EFEA]">€{pairingSubtotal}</span>
              </div>
            )}
            <div className="mt-2.5 flex items-baseline justify-between border-t border-[#C8A26A]/18 pt-2.5">
              <span className="font-mono text-[10px] tracking-[0.16em] text-[#C8A26A]">
                ESTIMATED EVENING
              </span>
              <span className="font-mono text-[17px] font-medium text-[#FFF1D6]">
                €{totalEstimate}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] italic text-[#C9BEB0]/75">
              No prepayment required — settled at the restaurant.
            </p>
          </div>
        </section>

        {/* 3. Guest Details */}
        <section aria-label="Guest details" className="space-y-3.5">
          <h3 className="font-mono text-[10px] tracking-[0.2em] text-[#C8A26A]">
            02 · GUEST DETAILS
          </h3>

          <div>
            <label
              htmlFor={nameId}
              className="block font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]"
            >
              FULL NAME <span className="text-[#C8A26A]">*</span>
            </label>
            <input
              id={nameId}
              type="text"
              required
              autoComplete="name"
              value={guestName}
              onChange={(e) => {
                setGuestName(e.target.value)
                if (formError) setFormError(null)
              }}
              placeholder="e.g. Elena Kovač"
              className="mt-1.5 w-full rounded-xl border border-[#C8A26A]/22 bg-[#1A1512] px-3.5 py-2.5 text-[13px] text-[#F4EFEA] placeholder:text-[#C9BEB0]/40 focus:border-[#C8A26A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={emailId}
                className="block font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]"
              >
                EMAIL <span className="text-[#C8A26A]">*</span>
              </label>
              <input
                id={emailId}
                type="email"
                required
                autoComplete="email"
                value={guestEmail}
                onChange={(e) => {
                  setGuestEmail(e.target.value)
                  if (formError) setFormError(null)
                }}
                placeholder="elena@domain.hr"
                className="mt-1.5 w-full rounded-xl border border-[#C8A26A]/22 bg-[#1A1512] px-3.5 py-2.5 text-[13px] text-[#F4EFEA] placeholder:text-[#C9BEB0]/40 focus:border-[#C8A26A] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={phoneId}
                className="block font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]"
              >
                PHONE (OPTIONAL)
              </label>
              <input
                id={phoneId}
                type="tel"
                autoComplete="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+385 91 ..."
                className="mt-1.5 w-full rounded-xl border border-[#C8A26A]/22 bg-[#1A1512] px-3.5 py-2.5 text-[13px] text-[#F4EFEA] placeholder:text-[#C9BEB0]/40 focus:border-[#C8A26A] focus:outline-none"
              />
            </div>
          </div>

          {/* Occasion Quick Pills */}
          <div>
            <span className="block font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]">
              OCCASION
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Occasion">
              {OCCASION_OPTIONS.map((item) => {
                const active = occasion === item
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setOccasion(item)}
                    className={`min-h-7 cursor-pointer rounded-full px-3 font-mono text-[10px] tracking-[0.1em] transition-colors ${
                      active
                        ? 'bg-[#C8A26A] font-medium text-[#0E0C0B]'
                        : 'border border-[#C8A26A]/20 bg-[#1A1512] text-[#C9BEB0] hover:border-[#C8A26A]/45 hover:text-[#F4EFEA]'
                    }`}
                  >
                    {item.toUpperCase()}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Dietary / Allergy Notes */}
          <div>
            <label
              htmlFor={notesId}
              className="block font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]"
            >
              ALLERGIES &amp; DIETARY NOTES
            </label>
            <textarea
              id={notesId}
              rows={2}
              value={dietaryNotes}
              onChange={(e) => setDietaryNotes(e.target.value)}
              placeholder="Shellfish allergy, pescatarian preference, celebration note..."
              className="mt-1.5 w-full resize-y rounded-xl border border-[#C8A26A]/22 bg-[#1A1512] px-3.5 py-2 text-[13px] text-[#F4EFEA] placeholder:text-[#C9BEB0]/40 focus:border-[#C8A26A] focus:outline-none"
            />
          </div>

          {formError && (
            <p
              id={errorId}
              role="alert"
              className="rounded-xl border border-[#e07a5f]/45 bg-[#2a1714] px-3.5 py-2.5 text-[12px] text-[#ffd6cc]"
            >
              {formError}
            </p>
          )}
        </section>
      </div>

      {/* 4. Sticky Submit Footer */}
      <div className="border-t border-[#C8A26A]/20 bg-[#120F0E]/96 px-6 py-4">
        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8A26A] px-5 font-mono text-[11px] font-medium tracking-[0.18em] text-[#0E0C0B] shadow-[0_0_28px_rgba(200,162,106,0.3)] transition-colors hover:bg-[#d8b47c] disabled:cursor-wait disabled:opacity-80"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>SECURING TABLE {table.id}...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CONFIRM RESERVATION</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}

export function BookingDrawer() {
  const {
    date,
    timeSlot,
    partySize,
    selectedTableId,
    isBookingDrawerOpen,
    activePassReservationId,
    userReservations,
    closeBookingDrawer,
    confirmReservation,
    returnToFloorPlanFromPass,
  } = useBookingStore()

  // Close drawer on Escape key
  useEffect(() => {
    if (!isBookingDrawerOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        if (activePassReservationId) {
          returnToFloorPlanFromPass()
        } else {
          closeBookingDrawer()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [
    isBookingDrawerOpen,
    activePassReservationId,
    closeBookingDrawer,
    returnToFloorPlanFromPass,
  ])

  const activePass = activePassReservationId
    ? userReservations.find((r) => r.id === activePassReservationId) ?? null
    : null

  const selectedTable = selectedTableId
    ? TABLES.find((t) => t.id === selectedTableId) ?? null
    : null

  const shouldRenderContent = isBookingDrawerOpen && (activePass || selectedTable)
  const existingCodes = new Set(userReservations.map((r) => r.code))

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={activePass ? 'Digital dining pass' : 'Reserve table'}
      aria-hidden={!shouldRenderContent}
      className={`fixed inset-y-0 right-0 z-40 w-full max-w-[440px] border-l border-[#C8A26A]/22 bg-[#120F0E]/95 shadow-[-24px_0_72px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-transform duration-300 ease-out ${
        shouldRenderContent
          ? 'pointer-events-auto translate-x-0'
          : 'pointer-events-none translate-x-full'
      }`}
    >
      {activePass ? (
        <ReservationPass
          reservation={activePass}
          onClose={closeBookingDrawer}
          onReturnToFloorPlan={returnToFloorPlanFromPass}
        />
      ) : (
        selectedTable && (
          <BookingForm
            key={selectedTable.id}
            table={selectedTable}
            date={date}
            timeSlot={timeSlot}
            partySize={partySize}
            existingCodes={existingCodes}
            onClose={closeBookingDrawer}
            onConfirm={confirmReservation}
          />
        )
      )}
    </div>
  )
}
