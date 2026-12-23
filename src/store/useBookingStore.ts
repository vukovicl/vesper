import { useSyncExternalStore } from 'react'
import { isTableBookable, TABLES } from '../data/tables.ts'
import type {
  AmbienceMode,
  CameraMode,
  PartySize,
  TimeSlot,
  ZoneFilter,
} from '../types/reservation.ts'

export interface BookingState {
  date: string
  timeSlot: TimeSlot
  partySize: PartySize
  activeZone: ZoneFilter
  selectedTableId: string | null
  hoveredTableId: string | null
  ambienceMode: AmbienceMode
  cameraMode: CameraMode
  /** Convenience flag synced with cameraMode === 'pov' */
  isSeatView: boolean
  /** Monotonic counter incremented when a programmatic camera transition is requested */
  cameraRequestId: number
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
}

export type BookingStore = BookingState & BookingActions

function getDefaultDateString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

let state: BookingState = {
  date: getDefaultDateString(),
  timeSlot: '19:30',
  partySize: 2,
  activeZone: 'all',
  selectedTableId: null,
  hoveredTableId: null,
  ambienceMode: 'candlelight',
  cameraMode: 'overview',
  isSeatView: false,
  cameraRequestId: 0,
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

function validateSelection(
  selectedTableId: string | null,
  timeSlot: TimeSlot,
  partySize: PartySize,
): string | null {
  if (!selectedTableId) return null
  const table = TABLES.find((t) => t.id === selectedTableId)
  if (!table || !isTableBookable(table, timeSlot, partySize)) {
    return null
  }
  return selectedTableId
}

export const bookingActions: BookingActions = {
  setDate(date) {
    updateState({ date })
  },

  setTimeSlot(timeSlot) {
    const validSelected = validateSelection(
      state.selectedTableId,
      timeSlot,
      state.partySize,
    )
    const droppedSelection = state.selectedTableId !== null && !validSelected
    updateState({
      timeSlot,
      selectedTableId: validSelected,
      cameraMode: validSelected ? state.cameraMode : 'overview',
      cameraRequestId: droppedSelection
        ? state.cameraRequestId + 1
        : state.cameraRequestId,
    })
  },

  setPartySize(partySize) {
    const validSelected = validateSelection(
      state.selectedTableId,
      state.timeSlot,
      partySize,
    )
    const droppedSelection = state.selectedTableId !== null && !validSelected
    updateState({
      partySize,
      selectedTableId: validSelected,
      cameraMode: validSelected ? state.cameraMode : 'overview',
      cameraRequestId: droppedSelection
        ? state.cameraRequestId + 1
        : state.cameraRequestId,
    })
  },

  setActiveZone(activeZone) {
    updateState({
      activeZone,
      selectedTableId: null,
      hoveredTableId: null,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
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
    if (!table || !isTableBookable(table, state.timeSlot, state.partySize)) {
      return
    }
    updateState({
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
    updateState({ ambienceMode })
  },

  toggleAmbienceMode() {
    updateState({
      ambienceMode:
        state.ambienceMode === 'candlelight' ? 'golden-hour' : 'candlelight',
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
