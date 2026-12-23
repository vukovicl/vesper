import { ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import type { UserReservation } from '../types/reservation.ts'

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatLocalICSDateTime(dateObj: Date): string {
  return (
    `${dateObj.getFullYear()}${pad2(dateObj.getMonth() + 1)}${pad2(dateObj.getDate())}` +
    `T${pad2(dateObj.getHours())}${pad2(dateObj.getMinutes())}00`
  )
}

function formatUtcTimestamp(dateObj: Date): string {
  return (
    `${dateObj.getUTCFullYear()}${pad2(dateObj.getUTCMonth() + 1)}${pad2(dateObj.getUTCDate())}` +
    `T${pad2(dateObj.getUTCHours())}${pad2(dateObj.getUTCMinutes())}${pad2(dateObj.getUTCSeconds())}Z`
  )
}

function escapeICSText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/**
 * Generates and downloads a standards-compliant .ics calendar invite
 * (`VESPER-Table-{tableId}.ics`) with a 2.5-hour dining duration.
 */
export function downloadReservationICS(reservation: UserReservation): void {
  const [yearStr, monthStr, dayStr] = reservation.date.split('-')
  const [hourStr, minuteStr] = reservation.timeSlot.split(':')

  const start = new Date(
    Number(yearStr),
    Number(monthStr) - 1,
    Number(dayStr),
    Number(hourStr),
    Number(minuteStr),
    0,
  )

  // Fine-dining seating duration: 2.5 hours (150 minutes)
  const end = new Date(start.getTime() + 150 * 60 * 1000)
  const now = new Date()

  const zoneName = ZONE_DISPLAY_NAMES[reservation.zone]
  const details = [
    `Reservation Code: ${reservation.code}`,
    `Guest: ${reservation.guestName}`,
    `Table: ${reservation.tableId} (${zoneName})`,
    `Party Size: ${reservation.partySize} Guests`,
    `Tasting Menu: ${reservation.menuName}`,
    `Beverage Pairing: ${reservation.pairingName}`,
    reservation.occasion !== 'None' ? `Occasion: ${reservation.occasion}` : null,
    reservation.dietaryNotes ? `Dietary Notes: ${reservation.dietaryNotes}` : null,
    'Please present your digital dining pass at the host desk upon arrival.',
  ]
    .filter((line): line is string => line !== null)
    .join('\n')

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VESPER Architectural Dining//Spatial Reservations//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reservation.code.toLowerCase()}@vesper-milan.it`,
    `DTSTAMP:${formatUtcTimestamp(now)}`,
    `DTSTART:${formatLocalICSDateTime(start)}`,
    `DTEND:${formatLocalICSDateTime(end)}`,
    `SUMMARY:${escapeICSText(`VESPER — Table ${reservation.tableId} (${reservation.code})`)}`,
    `LOCATION:${escapeICSText('VESPER — Architectural Dining, Via Brera 24, Milan')}`,
    `DESCRIPTION:${escapeICSText(details)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  const icsContent = `${lines.join('\r\n')}\r\n`
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = `VESPER-Table-${reservation.tableId}.ics`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
