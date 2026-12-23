import { useSyncExternalStore } from 'react'
import { TABLES } from '../data/tables.ts'
import type {
  AmbienceMode,
  CameraMode,
  PartySize,
  TimeSlot,
  UserReservation,
  ZoneFilter,
} from '../types/reservation.ts'
import { getTableStatus } from '../utils/availability.ts'

const RESERVATIONS_STORAGE_KEY = 'vesper_reservations_v1'

export interface ToastNotification {
  id: number
  message: string
}

export interface BookingState {
  date: string
  timeSlot: TimeSlot
  partySize: PartySize
  activeZone: ZoneFilter
  selectedTableId: string | null
  hoveredTableId: string | null
  ambienceMode: AmbienceMode
  hasManualAmbienceOverride: boolean
  cameraMode: CameraMode
  /** Convenience flag synced with cameraMode === 'pov' */
  isSeatView: boolean
  /** Monotonic counter incremented when a programmatic camera transition is requested */
  cameraRequestId: number
  /** Monotonic counter incremented when date/time/party/zone changes (drives 3D availability pulse) */
  filterChangeTick: number
  /** Persisted user reservations (loaded from localStorage) */
  userReservations: UserReservation[]
  /** Transient top notification banner */
  toast: ToastNotification | null
}

export interface BookingActions {
  setDate: (date: string) => void
  setTimeSlot: (timeSlot: TimeSlot) => void
  setPartySize: (partySize: PartySize) => void
  setActiveZone: (zone: ZoneFilter) => void
  selectTable: (tableId: string | null) => void
  setHoveredTableId: (tableId: string | null) => void
  setAmbienceMode: (mode: AmbienceMode) => void
  toggleAmbienceMode: () => void
  setCameraMode: (mode: CameraMode) => void
  enterSeatView: () => void
  exitSeatView: () => void
  backToFloorPlan: () => void
  resetView: () => void
  addReservation: (reservation: UserReservation) => void
  dismissToast: () => void
}

export type BookingStore = BookingState & BookingActions

function getDefaultDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function loadStoredReservations(): UserReservation[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RESERVATIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is UserReservation =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as UserReservation).id === 'string' &&
        typeof (item as UserReservation).tableId === 'string' &&
        typeof (item as UserReservation).date === 'string' &&
        typeof (item as UserReservation).timeSlot === 'string',
    )
  } catch {
    return []
  }
}

function persistReservations(reservations: UserReservation[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      RESERVATIONS_STORAGE_KEY,
      JSON.stringify(reservations),
    )
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function getSuggestedAmbience(slot: TimeSlot): AmbienceMode {
  return slot === '18:00' ? 'golden-hour' : 'candlelight'
}

let toastTimer: number | null = null
let nextToastId = 1

let state: BookingState = {
  date: getDefaultDateString(),
  timeSlot: '19:30',
  partySize: 2,
  activeZone: 'all',
  selectedTableId: null,
  hoveredTableId: null,
  ambienceMode: 'candlelight',
  hasManualAmbienceOverride: false,
  cameraMode: 'overview',
  isSeatView: false,
  cameraRequestId: 0,
  filterChangeTick: 0,
  userReservations: loadStoredReservations(),
  toast: null,
}

const listeners = new Set<() => void>()

function emitChange(): void {
  for (const listener of listeners) {
    listener()
  }
}

function updateState(partial: Partial<BookingState>): void {
  const nextCameraMode = partial.cameraMode ?? state.cameraMode
  state = {
    ...state,
    ...partial,
    isSeatView: nextCameraMode === 'pov',
  }
  emitChange()
}

function scheduleToast(message: string): ToastNotification {
  if (toastTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(toastTimer)
  }
  const notification: ToastNotification = { id: nextToastId++, message }
  if (typeof window !== 'undefined') {
    toastTimer = window.setTimeout(() => {
      if (state.toast?.id === notification.id) {
        updateState({ toast: null })
      }
      toastTimer = null
    }, 3500)
  }
  return notification
}

/**
 * Validates the currently selected table against updated filter params.
 * If invalid, exits Seat POV / Table Focus cleanly and returns a subtle toast.
 */
function guardSelectionAfterFilterChange(
  nextDate: string,
  nextTimeSlot: TimeSlot,
  nextPartySize: PartySize,
  nextReservations: UserReservation[],
): Pick<BookingState, 'selectedTableId' | 'cameraMode' | 'cameraRequestId' | 'toast'> {
  if (!state.selectedTableId) {
    return {
      selectedTableId: null,
      cameraMode: state.cameraMode,
      cameraRequestId: state.cameraRequestId,
      toast: state.toast,
    }
  }

  const table = TABLES.find((t) => t.id === state.selectedTableId)
  const isStillAvailable =
    table !== undefined &&
    getTableStatus(
      table,
      nextDate,
      nextTimeSlot,
      nextPartySize,
      nextReservations,
    ) === 'available'

  if (isStillAvailable) {
    return {
      selectedTableId: state.selectedTableId,
      cameraMode: state.cameraMode,
      cameraRequestId: state.cameraRequestId,
      toast: state.toast,
    }
  }

  const toast = scheduleToast(
    `${state.selectedTableId} is unavailable for ${nextPartySize} guests at ${nextTimeSlot} — showing available tables`,
  )

  return {
    selectedTableId: null,
    cameraMode: 'overview',
    cameraRequestId: state.cameraRequestId + 1,
    toast,
  }
}

export const bookingActions: BookingActions = {
  setDate(date) {
    if (!date || date === state.date) return
    const guarded = guardSelectionAfterFilterChange(
      date,
      state.timeSlot,
      state.partySize,
      state.userReservations,
    )
    updateState({
      date,
      filterChangeTick: state.filterChangeTick + 1,
      ...guarded,
    })
  },

  setTimeSlot(timeSlot) {
    if (timeSlot === state.timeSlot) return
    const guarded = guardSelectionAfterFilterChange(
      state.date,
      timeSlot,
      state.partySize,
      state.userReservations,
    )
    const nextAmbience = state.hasManualAmbienceOverride
      ? state.ambienceMode
      : getSuggestedAmbience(timeSlot)

    updateState({
      timeSlot,
      ambienceMode: nextAmbience,
      filterChangeTick: state.filterChangeTick + 1,
      ...guarded,
    })
  },

  setPartySize(partySize) {
    if (partySize === state.partySize) return
    const guarded = guardSelectionAfterFilterChange(
      state.date,
      state.timeSlot,
      partySize,
      state.userReservations,
    )
    updateState({
      partySize,
      filterChangeTick: state.filterChangeTick + 1,
      ...guarded,
    })
  },

  setActiveZone(activeZone) {
    updateState({
      activeZone,
      selectedTableId: null,
      hoveredTableId: null,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
      filterChangeTick: state.filterChangeTick + 1,
    })
  },

  selectTable(tableId) {
    if (tableId === null) {
      if (state.selectedTableId === null && state.cameraMode === 'overview') {
        return
      }
      updateState({
        selectedTableId: null,
        cameraMode: 'overview',
        cameraRequestId: state.cameraRequestId + 1,
      })
      return
    }
    if (tableId === state.selectedTableId && state.cameraMode === 'table-focus') {
      return
    }
    const table = TABLES.find((t) => t.id === tableId)
    if (!table) return

    const status = getTableStatus(
      table,
      state.date,
      state.timeSlot,
      state.partySize,
      state.userReservations,
    )
    if (status !== 'available') {
      return
    }

    // If clicking an available table outside the currently filtered zone, switch zone seamlessly
    const nextZone =
      state.activeZone !== 'all' && state.activeZone !== table.zone
        ? table.zone
        : state.activeZone

    updateState({
      activeZone: nextZone,
      selectedTableId: tableId,
      hoveredTableId: null,
      cameraMode: 'table-focus',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  setHoveredTableId(hoveredTableId) {
    if (state.hoveredTableId === hoveredTableId) return
    updateState({ hoveredTableId })
  },

  setAmbienceMode(ambienceMode) {
    updateState({
      ambienceMode,
      hasManualAmbienceOverride: true,
    })
  },

  toggleAmbienceMode() {
    updateState({
      ambienceMode:
        state.ambienceMode === 'candlelight' ? 'golden-hour' : 'candlelight',
      hasManualAmbienceOverride: true,
    })
  },

  setCameraMode(cameraMode) {
    updateState({
      cameraMode,
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  enterSeatView() {
    if (!state.selectedTableId) return
    updateState({
      cameraMode: 'pov',
      hoveredTableId: null,
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  exitSeatView() {
    if (!state.selectedTableId) {
      updateState({
        cameraMode: 'overview',
        cameraRequestId: state.cameraRequestId + 1,
      })
      return
    }
    updateState({
      cameraMode: 'table-focus',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  backToFloorPlan() {
    updateState({
      selectedTableId: null,
      hoveredTableId: null,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  resetView() {
    updateState({
      activeZone: 'all',
      selectedTableId: null,
      hoveredTableId: null,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  addReservation(reservation) {
    const nextReservations = [...state.userReservations, reservation]
    persistReservations(nextReservations)
    const guarded = guardSelectionAfterFilterChange(
      state.date,
      state.timeSlot,
      state.partySize,
      nextReservations,
    )
    updateState({
      userReservations: nextReservations,
      filterChangeTick: state.filterChangeTick + 1,
      ...guarded,
    })
  },

  dismissToast() {
    if (toastTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(toastTimer)
      toastTimer = null
    }
    updateState({ toast: null })
  },
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getBookingState(): BookingState {
  return state
}

export function useBookingStore(): BookingStore {
  const snapshot = useSyncExternalStore(subscribe, getBookingState, getBookingState)
  return {
    ...snapshot,
    ...bookingActions,
  }
}
