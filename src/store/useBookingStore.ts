import { useSyncExternalStore } from 'react'
import { TABLES } from '../data/tables.ts'
import type {
  AmbienceMode,
  CameraMode,
  GuestFilter,
  PairingOptionId,
  PartySize,
  TastingMenuId,
  TimeSlot,
  UserReservation,
  ZoneFilter,
} from '../types/reservation.ts'
import {
  getNavigableAvailableTables,
  getTableStatus,
} from '../utils/availability.ts'
import {
  alignToFloorPlanSmooth,
  getFloorPlanAnchorY,
} from '../utils/scrollController.ts'
import { soundEngine } from '../utils/soundEngine.ts'

const RESERVATIONS_STORAGE_KEY = 'vesper_reservations_v1'

/**
 * High-frequency mutable scroll progress ref (0 = Hero top, 1 = 3D Floor Plan)
 * read directly by CameraRig in useFrame at 60 FPS without triggering React re-renders.
 */
export const heroTransitionRef = { current: 0 }

export interface ToastNotification {
  id: number
  message: string
}

export interface BookingState {
  date: string
  timeSlot: TimeSlot
  partySize: GuestFilter
  activeZone: ZoneFilter
  selectedTableId: string | null
  /** Optional non-selectable table ID focused in 3D from My Bookings */
  focusedTableId: string | null
  hoveredTableId: string | null
  /** Optional menu pre-selected from the Tasting Menus section below the 3D floor plan */
  preselectedMenuId: TastingMenuId | null
  /** Optional beverage pairing pre-selected from the Tasting Menus dossier */
  preselectedPairingId: PairingOptionId | null
  ambienceMode: AmbienceMode
  hasManualAmbienceOverride: boolean
  cameraMode: CameraMode
  /** Convenience flag synced with cameraMode === 'pov' */
  isSeatView: boolean
  /** Browse Mode (false: native page scroll) vs Interactive 3D Mode (true: full OrbitControls + scroll lock) */
  is3DActive: boolean
  /** True only while user is viewing the active 3D floor plan (not Hero or lower sections) */
  isFloorPlanVisible: boolean
  /** Quantized hero scroll progress (0..1) for smooth HUD fades without per-pixel churn */
  heroTransition: number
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
  /** Session-only ambient audio state (always starts muted/false on page load) */
  isAudioEnabled: boolean
  /** Transient top notification banner */
  toast: ToastNotification | null
}

export interface BookingActions {
  setDate: (date: string) => void
  setTimeSlot: (timeSlot: TimeSlot) => void
  setPartySize: (partySize: GuestFilter) => void
  setActiveZone: (zone: ZoneFilter) => void
  selectTable: (tableId: string | null) => void
  stepSelectedTable: (direction: 1 | -1) => void
  setHoveredTableId: (tableId: string | null) => void
  hoverTable: (tableId: string) => void
  scheduleUnhoverTable: (tableId: string) => void
  setAmbienceMode: (mode: AmbienceMode) => void
  toggleAmbienceMode: () => void
  setCameraMode: (mode: CameraMode) => void
  enterSeatView: () => void
  exitSeatView: () => void
  backToFloorPlan: () => void
  resetView: () => void
  enter3DMode: (options?: {
    zone?: ZoneFilter
    menuId?: TastingMenuId | null
    pairingId?: PairingOptionId | null
    skipScrollAlign?: boolean
  }) => void
  exit3DMode: () => void
  setFloorPlanVisible: (visible: boolean) => void
  setHeroTransition: (progress: number) => void
  openBookingDrawer: () => void
  closeBookingDrawer: () => void
  confirmReservation: (reservation: UserReservation) => void
  returnToFloorPlanFromPass: () => void
  openMyBookings: () => void
  closeMyBookings: () => void
  viewReservationPass: (reservationId: string) => void
  focusReservationIn3D: (reservation: UserReservation) => void
  cancelReservation: (reservationId: string) => void
  toggleAudio: () => void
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

export function getFloorPlanScrollTargetY(): number {
  return getFloorPlanAnchorY()
}

let toastTimer: number | null = null
let hoverClearTimer: number | null = null
let nextToastId = 1

const HOVER_GRACE_MS = 65

function cancelPendingUnhover(): void {
  if (hoverClearTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(hoverClearTimer)
    hoverClearTimer = null
  }
}

let state: BookingState = {
  date: getDefaultDateString(),
  timeSlot: '19:30',
  partySize: 'all',
  activeZone: 'all',
  selectedTableId: null,
  focusedTableId: null,
  hoveredTableId: null,
  preselectedMenuId: null,
  preselectedPairingId: null,
  ambienceMode: 'candlelight',
  hasManualAmbienceOverride: false,
  cameraMode: 'overview',
  isSeatView: false,
  is3DActive: false,
  isFloorPlanVisible: false,
  heroTransition: 0,
  cameraRequestId: 0,
  filterChangeTick: 0,
  userReservations: loadStoredReservations(),
  isBookingDrawerOpen: false,
  activePassReservationId: null,
  isMyBookingsOpen: false,
  isAudioEnabled: false,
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

function alignScrollToFloorPlan(): void {
  alignToFloorPlanSmooth()
}

/**
 * Validates the currently selected table against updated filter params.
 * If invalid, exits Seat POV / Table Focus & closes Booking Drawer with a subtle toast.
 */
function guardSelectionAfterFilterChange(
  nextDate: string,
  nextTimeSlot: TimeSlot,
  nextPartySize: GuestFilter,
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

  const guestDesc =
    nextPartySize === 'all' ? 'this seating' : `${nextPartySize} guests`
  const toast = scheduleToast(
    `${state.selectedTableId} is unavailable for ${guestDesc} at ${nextTimeSlot} — showing available tables`,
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
    if (!state.is3DActive && heroTransitionRef.current > 0.72) {
      alignScrollToFloorPlan()
    }
    updateState({
      date,
      is3DActive: state.is3DActive || heroTransitionRef.current > 0.72,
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
    if (nextAmbience !== state.ambienceMode) {
      soundEngine.setAmbience(nextAmbience)
    }
    if (!state.is3DActive && heroTransitionRef.current > 0.72) {
      alignScrollToFloorPlan()
    }

    updateState({
      timeSlot,
      ambienceMode: nextAmbience,
      is3DActive: state.is3DActive || heroTransitionRef.current > 0.72,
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
    if (!state.is3DActive && heroTransitionRef.current > 0.72) {
      alignScrollToFloorPlan()
    }
    updateState({
      partySize,
      is3DActive: state.is3DActive || heroTransitionRef.current > 0.72,
      filterChangeTick: state.filterChangeTick + 1,
      ...guarded,
    })
  },

  setActiveZone(activeZone) {
    if (!state.is3DActive) {
      alignScrollToFloorPlan()
    }
    updateState({
      activeZone,
      is3DActive: true,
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

    if (!state.is3DActive) {
      alignScrollToFloorPlan()
    }

    cancelPendingUnhover()

    const nextZone =
      state.activeZone !== 'all' && state.activeZone !== table.zone
        ? table.zone
        : state.activeZone

    soundEngine.playTableSelect()

    // 1-click activation: activates 3D mode AND selects + focuses the table simultaneously
    updateState({
      is3DActive: true,
      isFloorPlanVisible: true,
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

  stepSelectedTable(direction) {
    if (!state.selectedTableId || state.isBookingDrawerOpen || state.isMyBookingsOpen) {
      return
    }
    const list = getNavigableAvailableTables(
      state.date,
      state.timeSlot,
      state.partySize,
      state.activeZone,
      state.userReservations,
    )
    if (list.length <= 1) return

    const currentIdx = list.findIndex((t) => t.id === state.selectedTableId)
    const baseIdx = currentIdx === -1 ? 0 : currentIdx
    const nextIdx = (baseIdx + direction + list.length) % list.length
    const nextTable = list[nextIdx]

    cancelPendingUnhover()
    soundEngine.playTableSelect()

    // Preserve Seat POV mode if guest is already seated, otherwise stay in 3/4 Table Focus
    const nextCameraMode: CameraMode =
      state.cameraMode === 'pov' ? 'pov' : 'table-focus'

    updateState({
      is3DActive: true,
      selectedTableId: nextTable.id,
      focusedTableId: null,
      hoveredTableId: null,
      cameraMode: nextCameraMode,
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  setHoveredTableId(hoveredTableId) {
    cancelPendingUnhover()
    if (hoveredTableId === null && typeof document !== 'undefined') {
      document.body.style.cursor = 'auto'
    }
    if (state.hoveredTableId === hoveredTableId) return
    updateState({ hoveredTableId })
  },

  hoverTable(tableId) {
    cancelPendingUnhover()
    if (
      !state.isFloorPlanVisible ||
      state.selectedTableId !== null ||
      state.isSeatView ||
      state.isBookingDrawerOpen ||
      state.isMyBookingsOpen
    ) {
      if (state.hoveredTableId !== null) {
        updateState({ hoveredTableId: null })
      }
      return
    }
    if (state.hoveredTableId === tableId) return
    updateState({ hoveredTableId: tableId })
  },

  scheduleUnhoverTable(tableId) {
    cancelPendingUnhover()
    if (typeof window === 'undefined') {
      if (state.hoveredTableId === tableId) {
        updateState({ hoveredTableId: null })
      }
      return
    }
    hoverClearTimer = window.setTimeout(() => {
      hoverClearTimer = null
      if (state.hoveredTableId === tableId) {
        updateState({ hoveredTableId: null })
      }
    }, HOVER_GRACE_MS)
  },

  setAmbienceMode(ambienceMode) {
    if (ambienceMode !== state.ambienceMode) {
      soundEngine.setAmbience(ambienceMode)
      soundEngine.playModeSwitch()
    }
    updateState({
      ambienceMode,
      hasManualAmbienceOverride: true,
    })
  },

  toggleAmbienceMode() {
    const next =
      state.ambienceMode === 'candlelight' ? 'golden-hour' : 'candlelight'
    soundEngine.setAmbience(next)
    soundEngine.playModeSwitch()
    updateState({
      ambienceMode: next,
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
    cancelPendingUnhover()
    soundEngine.playModeSwitch()
    updateState({
      is3DActive: true,
      cameraMode: 'pov',
      hoveredTableId: null,
      isBookingDrawerOpen: false,
      isMyBookingsOpen: false,
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  exitSeatView() {
    soundEngine.playModeSwitch()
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

  enter3DMode(options) {
    if (!options?.skipScrollAlign) {
      alignScrollToFloorPlan()
    }
    const nextZone = options?.zone ?? state.activeZone
    const nextMenuId =
      options?.menuId !== undefined ? options.menuId : state.preselectedMenuId
    const nextPairingId =
      options?.pairingId !== undefined
        ? options.pairingId
        : state.preselectedPairingId
    const shouldMoveCamera = options?.zone !== undefined || !options?.skipScrollAlign

    updateState({
      is3DActive: true,
      isFloorPlanVisible: true,
      activeZone: nextZone,
      preselectedMenuId: nextMenuId,
      preselectedPairingId: nextPairingId,
      selectedTableId: options?.zone ? null : state.selectedTableId,
      focusedTableId: null,
      isMyBookingsOpen: false,
      cameraMode: options?.zone ? 'overview' : state.cameraMode,
      cameraRequestId: shouldMoveCamera
        ? state.cameraRequestId + 1
        : state.cameraRequestId,
      filterChangeTick: options?.zone
        ? state.filterChangeTick + 1
        : state.filterChangeTick,
    })
  },

  exit3DMode() {
    if (!state.is3DActive) return
    cancelPendingUnhover()
    updateState({
      is3DActive: false,
      selectedTableId: null,
      focusedTableId: null,
      hoveredTableId: null,
      isBookingDrawerOpen: false,
      activePassReservationId: null,
      cameraMode: 'overview',
    })
  },

  setFloorPlanVisible(visible) {
    if (!visible) {
      cancelPendingUnhover()
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto'
      }
      if (!state.isFloorPlanVisible && state.hoveredTableId === null) {
        return
      }
      updateState({
        isFloorPlanVisible: false,
        hoveredTableId: null,
      })
      return
    }
    if (state.isFloorPlanVisible) return
    updateState({ isFloorPlanVisible: true })
  },

  setHeroTransition(progress) {
    const clamped = Math.max(0, Math.min(1, progress))
    heroTransitionRef.current = clamped
    // Quantize to 0.02 steps (plus exact 0 and 1 endpoints) to keep React HUD ultra-smooth without churn
    const quantized =
      clamped <= 0.005
        ? 0
        : clamped >= 0.995
          ? 1
          : Math.round(clamped * 50) / 50
    if (quantized !== state.heroTransition) {
      updateState({ heroTransition: quantized })
    }
  },

  openBookingDrawer() {
    if (!state.selectedTableId) return
    cancelPendingUnhover()
    const exitingPov = state.cameraMode === 'pov'
    updateState({
      is3DActive: true,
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
    soundEngine.playBookingConfirmed()
    updateState({
      userReservations: nextReservations,
      selectedTableId: null,
      focusedTableId: reservation.tableId,
      preselectedMenuId: null,
      preselectedPairingId: null,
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
    cancelPendingUnhover()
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
    alignScrollToFloorPlan()
    cancelPendingUnhover()
    const nextAmbience = state.hasManualAmbienceOverride
      ? state.ambienceMode
      : getSuggestedAmbience(reservation.timeSlot)
    if (nextAmbience !== state.ambienceMode) {
      soundEngine.setAmbience(nextAmbience)
    }
    const matchingFilter: GuestFilter =
      reservation.partySize === 2 ||
      reservation.partySize === 4 ||
      reservation.partySize === 6 ||
      reservation.partySize === 8
        ? (reservation.partySize as PartySize)
        : 'all'
    updateState({
      is3DActive: true,
      date: reservation.date,
      timeSlot: reservation.timeSlot,
      partySize: matchingFilter,
      activeZone: reservation.zone,
      ambienceMode: nextAmbience,
      selectedTableId: null,
      focusedTableId: reservation.tableId,
      hoveredTableId: null,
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

  toggleAudio() {
    const next = !state.isAudioEnabled
    soundEngine.setAmbience(state.ambienceMode)
    updateState({ isAudioEnabled: next })
    void soundEngine.setEnabled(next).then((actual) => {
      if (actual !== state.isAudioEnabled) {
        updateState({ isAudioEnabled: actual })
      }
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
