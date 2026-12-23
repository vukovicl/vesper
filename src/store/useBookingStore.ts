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
  ambienceMode: AmbienceMode
  cameraMode: CameraMode
  /** Monotonic counter incremented when a programmatic camera transition is requested */
  cameraRequestId: number
}

export interface BookingActions {
  setDate: (date: string) => void
  setTimeSlot: (timeSlot: TimeSlot) => void
  setPartySize: (partySize: PartySize) => void
  setActiveZone: (zone: ZoneFilter) => void
  selectTable: (tableId: string | null) => void
  setAmbienceMode: (mode: AmbienceMode) => void
  toggleAmbienceMode: () => void
  setCameraMode: (mode: CameraMode) => void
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
  ambienceMode: 'candlelight',
  cameraMode: 'overview',
  cameraRequestId: 0,
}

const listeners = new Set<() => void>()

function emitChange(): void {
  for (const listener of listeners) {
    listener()
  }
}

function updateState(partial: Partial<BookingState>): void {
  state = { ...state, ...partial }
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
    updateState({
      timeSlot,
      selectedTableId: validSelected,
      cameraMode: validSelected ? state.cameraMode : 'overview',
    })
  },

  setPartySize(partySize) {
    const validSelected = validateSelection(
      state.selectedTableId,
      state.timeSlot,
      partySize,
    )
    updateState({
      partySize,
      selectedTableId: validSelected,
      cameraMode: validSelected ? state.cameraMode : 'overview',
    })
  },

  setActiveZone(activeZone) {
    const selectedTable = state.selectedTableId
      ? TABLES.find((t) => t.id === state.selectedTableId)
      : null
    const keepSelection =
      selectedTable && (activeZone === 'all' || selectedTable.zone === activeZone)
    updateState({
      activeZone,
      selectedTableId: keepSelection ? state.selectedTableId : null,
      cameraMode: 'overview',
      cameraRequestId: state.cameraRequestId + 1,
    })
  },

  selectTable(tableId) {
    if (tableId === null || tableId === state.selectedTableId) {
      updateState({
        selectedTableId: null,
        cameraMode: 'overview',
      })
      return
    }
    const table = TABLES.find((t) => t.id === tableId)
    if (!table || !isTableBookable(table, state.timeSlot, state.partySize)) {
      return
    }
    updateState({
      selectedTableId: tableId,
      cameraMode: 'table-focus',
      cameraRequestId: state.cameraRequestId + 1,
    })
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

  resetView() {
    updateState({
      activeZone: 'all',
      selectedTableId: null,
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
