import { TABLES, TIME_SLOTS, ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import type {
  GuestFilter,
  RestaurantTable,
  TableAvailabilityStatus,
  TimeSlot,
  UserReservation,
  ZoneFilter,
  ZoneId,
} from '../types/reservation.ts'

/**
 * Deterministic 32-bit FNV-1a hash returning a stable float in [0, 1).
 */
function deterministicScore(seed: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  hash ^= hash >>> 16
  hash = Math.imul(hash, 0x85ebca6b)
  hash ^= hash >>> 13
  hash = Math.imul(hash, 0xc2b2ae35)
  hash ^= hash >>> 16
  return (hash >>> 0) / 4294967296
}

/**
 * Target number of occupied tables out of 12 per seating slot:
 * - 18:00 & 22:15 -> 3 occupied (75% free)
 * - 19:30 & 21:00 -> 4 occupied (67% free, prime dinner rush)
 */
function getOccupiedQuota(timeSlot: TimeSlot): number {
  return timeSlot === '19:30' || timeSlot === '21:00' ? 4 : 3
}

function getDeterministicallyOccupiedIds(
  date: string,
  timeSlot: TimeSlot,
): Set<string> {
  const ranked = TABLES.map((table) => ({
    id: table.id,
    score: deterministicScore(`${date}-${timeSlot}-${table.id}`),
  })).sort((a, b) => a.score - b.score)

  const quota = getOccupiedQuota(timeSlot)
  return new Set(ranked.slice(0, quota).map((item) => item.id))
}

/**
 * Pure deterministic availability engine for VESPER.
 * When guests === 'all', capacity incompatibility checks are skipped so every non-occupied
 * table across all 4 dining zones shows as 'available'.
 */
export function getTableStatus(
  table: RestaurantTable,
  date: string,
  timeSlot: TimeSlot,
  guests: GuestFilter,
  userReservations: readonly UserReservation[],
): TableAvailabilityStatus {
  const hasUserBooking = userReservations.some(
    (res) =>
      res.tableId === table.id &&
      res.date === date &&
      res.timeSlot === timeSlot,
  )
  if (hasUserBooking) {
    return 'occupied'
  }

  const occupiedIds = getDeterministicallyOccupiedIds(date, timeSlot)
  if (occupiedIds.has(table.id)) {
    return 'occupied'
  }

  if (guests !== 'all' && (guests < table.minGuests || guests > table.capacity)) {
    return 'incompatible'
  }

  return 'available'
}

/**
 * Returns the ordered list of available tables matching the current filter
 * (order: T01 -> ... -> T08 -> C01 -> C02 -> V01 -> V02) for Left/Right table stepping.
 */
export function getNavigableAvailableTables(
  date: string,
  timeSlot: TimeSlot,
  guests: GuestFilter,
  activeZone: ZoneFilter,
  userReservations: readonly UserReservation[],
): RestaurantTable[] {
  return TABLES.filter((table) => {
    if (activeZone !== 'all' && table.zone !== activeZone) {
      return false
    }
    return (
      getTableStatus(table, date, timeSlot, guests, userReservations) ===
      'available'
    )
  })
}

export function getZoneAvailableCounts(
  date: string,
  timeSlot: TimeSlot,
  guests: GuestFilter,
  userReservations: readonly UserReservation[],
): Record<ZoneFilter, number> {
  const counts: Record<ZoneFilter, number> = {
    all: 0,
    window: 0,
    main: 0,
    counter: 0,
    vault: 0,
  }

  for (const table of TABLES) {
    if (
      getTableStatus(table, date, timeSlot, guests, userReservations) ===
      'available'
    ) {
      counts.all += 1
      counts[table.zone] += 1
    }
  }

  return counts
}

export type SmartRecoverySuggestion =
  | {
      kind: 'zone'
      targetZone: ZoneId
      message: string
      cta: string
    }
  | {
      kind: 'slot'
      targetSlot: TimeSlot
      message: string
      cta: string
    }

export function getSmartSuggestion(
  activeZone: ZoneFilter,
  date: string,
  timeSlot: TimeSlot,
  guests: GuestFilter,
  userReservations: readonly UserReservation[],
): SmartRecoverySuggestion | null {
  const counts = getZoneAvailableCounts(date, timeSlot, guests, userReservations)
  if (counts[activeZone] > 0) return null

  if (activeZone !== 'all') {
    const zoneOrder: ZoneId[] = ['vault', 'main', 'window', 'counter']
    let bestZone: ZoneId | null = null
    let bestCount = 0
    for (const z of zoneOrder) {
      if (z !== activeZone && counts[z] > bestCount) {
        bestZone = z
        bestCount = counts[z]
      }
    }
    if (bestZone) {
      const currentName = ZONE_DISPLAY_NAMES[activeZone]
      const targetName = ZONE_DISPLAY_NAMES[bestZone]
      return {
        kind: 'zone',
        targetZone: bestZone,
        message:
          guests === 'all'
            ? `NO ${currentName} TABLES AT ${timeSlot}`
            : `NO ${currentName} TABLES FOR ${guests}`,
        cta: `VIEW ${targetName}`,
      }
    }
  }

  for (const altSlot of TIME_SLOTS) {
    if (altSlot === timeSlot) continue
    const altCounts = getZoneAvailableCounts(date, altSlot, guests, userReservations)
    if (altCounts[activeZone] > 0 || altCounts.all > 0) {
      return {
        kind: 'slot',
        targetSlot: altSlot,
        message: `FULLY BOOKED AT ${timeSlot}`,
        cta: `TRY ${altSlot}`,
      }
    }
  }

  return null
}
