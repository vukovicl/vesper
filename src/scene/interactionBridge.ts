import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

/**
 * Shared zero-re-render pointer & OrbitControls bridge enabling:
 * 1. Instant post-scroll hover raycasting from the last known cursor position
 * 2. Synchronous OrbitControls unlock on pointerdown-capture for 1-gesture Click & Drag
 */
export const lastPointerRef = {
  clientX: 0,
  clientY: 0,
  hasMoved: false,
}

export const orbitControlsBridge: { current: OrbitControlsImpl | null } = {
  current: null,
}

export const dragActivationRef = {
  isDraggingFromBrowse: false,
}
