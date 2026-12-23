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
  /** Optional non-selectable table ID focused in 3D from My Bookings */
  focusedTableId: string | null
  hoveredTableId: string | null
  ambienceMode: AmbienceMode
  hasManualAmbienceOverride: boolean
  cameraMode: CameraMode
  /** Convenience flag synced with cameraMode === 'pov' */
  isSeatView: boolean
  /** Monotonic counter incremented when a programmatic camera transition is requested */
  cameraRequestId: number
  /** Monotonic counter incremented when date/time/party/zone/reservations change */
  filterChangeTick: number
  /** Persisted user reservations (loaded from localStorage) */
  userReservations: UserReservation[]
  /** Booking drawer open state */
  isBookingDrawerOpen: boolean
  /** Reservation ID currently displayed inside ReservationPass */
  activePassReservationId: string | null
  /** My Bookings drawer open state */
  isMyBookingsOpen: boolean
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
  openBookingDrawer: () => void
  closeBookingDrawer: () => void
  confirmReservation: (reservation: UserReservation) => void
  returnToFloorPlanFromPass: () => void
  openMyBookings: () => void
  closeMyBookings: () => void
  viewReservationPass: (reservationId: string) => void
  focusReservationIn3D: (reservation: UserReservation) => void
  cancelReservation: (reservationId: string) => void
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
        typeof (item as UserReservation).code === 'string' &&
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
  focusedTableId: null,
  hoveredTableId: null,
  ambienceMode: 'candlelight',
  hasManualAmbienceOverride: false,
  cameraMode: 'overview',
  isSeatView: false,
  cameraRequestId: 0,
  filterChangeTick: 0,
  userReservations: loadStoredReservations(),
  isBookingDrawerOpen: false,
  activePassReservationId: null,
  isMyBookingsOpen: false,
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
 * If invalid, exits Seat POV / Table Focus & closes Booking Drawer with a subtle toast.
 */
function guardSelectionAfterFilterChange(
  nextDate: string,
  nextTimeSlot: TimeSlot,
  nextPartySize: PartySize,
  nextReservations: UserReservation[],
): Pick<
  BookingState,
  | 'selectedTableId'
  | 'focusedTableId'
  | 'cameraMode'
  | 'cameraRequestId'
  | 'isBookingDrawerOpen'
  | 'toast'
> {
  if (!state.selectedTableId) {
    return {
      selectedTableId: null,
      focusedTableId: null,
      cameraMode: state.cameraMode,
      cameraRequestId: state.cameraRequestId,
      isBookingDrawerOpen: state.isBookingDrawerOpen,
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
      focusedTableId: null,
      cameraMode: state.cameraMode,
      cameraRequestId: state.cameraRequestId,
      isBookingDrawerOpen: state.isBookingDrawerOpen,
      toast: state.toast,
    }
  }

  const toast = scheduleToast(
    `${state.selectedTableId} is unavailable for ${nextPartySize} guests at ${nextTimeSlot} — showing available tables`,
  )

  return {
    selectedTableId: null,
    focusedTableId: null,
    cameraMode: 'overview',
    cameraRequestId: state.cameraRequestId + 1,
    isBookingDrawerOpen: state.activePassReservationId !== null,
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
      focusedTableId: null,
      hoveredTableId: null,
      isBookingDrawerOpen: false,
      activePassReservationId: null,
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
        focusedTableId: null,
        isBookingDrawerOpen: false,
        activePassReservationId: null,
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

    const nextZone =
      state.activeZone !== 'all' && state.activeZone !== table.zone
        ? table.zone
        : state.activeZone

    updateState({
      activeZone: nextZone,
      selectedTableId: tableId,
      focusedTableId: null,
      hoveredTableId: null,
      isMyBookingsOpen: false,
      activePassReservationId: null,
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
      isBookingDrawerOpen: false,
      isMyBookingsOpen: false,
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
      focusedTableId: null,
      hoveredTableId: null,
      isBookingDrawerOpen: false,
      activePassReservationId: null,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  resetView() {
    updateState({
      activeZone: 'all',
      selectedTableId: null,
      focusedTableId: null,
      hoveredTableId: null,
      isBookingDrawerOpen: false,
      activePassReservationId: null,
      isMyBookingsOpen: false,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  openBookingDrawer() {
    if (!state.selectedTableId) return
    const exitingPov = state.cameraMode === 'pov'
    updateState({
      isBookingDrawerOpen: true,
      activePassReservationId: null,
      isMyBookingsOpen: false,
      hoveredTableId: null,
      cameraMode: 'table-focus',
      cameraRequestId: exitingPov
        ? state.cameraRequestId + 1
        : state.cameraRequestId,
    })
  },

  closeBookingDrawer() {
    updateState({
      isBookingDrawerOpen: false,
      activePassReservationId: null,
    })
  },

  confirmReservation(reservation) {
    const nextReservations = [reservation, ...state.userReservations]
    persistReservations(nextReservations)
    // Clear selectedTableId so the 3D table immediately flips to 'occupied' with its Reserved tent,
    // while keeping focusedTableId so the camera stays gracefully framed on that table until user returns.
    updateState({
      userReservations: nextReservations,
      selectedTableId: null,
      focusedTableId: reservation.tableId,
      isBookingDrawerOpen: true,
      activePassReservationId: reservation.id,
      filterChangeTick: state.filterChangeTick + 1,
    })
  },

  returnToFloorPlanFromPass() {
    updateState({
      isBookingDrawerOpen: false,
      activePassReservationId: null,
      selectedTableId: null,
      focusedTableId: null,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  openMyBookings() {
    const exitingPov = state.cameraMode === 'pov'
    updateState({
      isMyBookingsOpen: true,
      isBookingDrawerOpen: false,
      activePassReservationId: null,
      hoveredTableId: null,
      cameraMode: exitingPov ? 'overview' : state.cameraMode,
      cameraRequestId: exitingPov
        ? state.cameraRequestId + 1
        : state.cameraRequestId,
    })
  },

  closeMyBookings() {
    updateState({ isMyBookingsOpen: false })
  },

  viewReservationPass(reservationId) {
    const target = state.userReservations.find((r) => r.id === reservationId)
    if (!target) return
    updateState({
      isMyBookingsOpen: false,
      isBookingDrawerOpen: true,
      activePassReservationId: reservationId,
    })
  },

  focusReservationIn3D(reservation) {
    const nextAmbience = state.hasManualAmbienceOverride
      ? state.ambienceMode
      : getSuggestedAmbience(reservation.timeSlot)
    updateState({
      date: reservation.date,
      timeSlot: reservation.timeSlot,
      partySize: reservation.partySize,
      activeZone: reservation.zone,
      ambienceMode: nextAmbience,
      selectedTableId: null,
      focusedTableId: reservation.tableId,
      isMyBookingsOpen: false,
      isBookingDrawerOpen: false,
      activePassReservationId: null,
      cameraMode: 'table-focus',
      cameraRequestId: state.cameraRequestId + 1,
      filterChangeTick: state.filterChangeTick + 1,
    })
  },

  cancelReservation(reservationId) {
    const target = state.userReservations.find((r) => r.id === reservationId)
    if (!target) return
    const nextReservations = state.userReservations.filter(
      (r) => r.id !== reservationId,
    )
    persistReservations(nextReservations)

    const closingPass = state.activePassReservationId === reservationId
    const toast = scheduleToast(
      `Reservation ${target.code} cancelled — Table ${target.tableId} is available again`,
    )

    updateState({
      userReservations: nextReservations,
      activePassReservationId: closingPass ? null : state.activePassReservationId,
      isBookingDrawerOpen: closingPass ? false : state.isBookingDrawerOpen,
      isMyBookingsOpen: nextReservations.length > 0 ? state.isMyBookingsOpen : false,
      focusedTableId:
        state.focusedTableId === target.tableId ? null : state.focusedTableId,
      filterChangeTick: state.filterChangeTick + 1,
      toast,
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
