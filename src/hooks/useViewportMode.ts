import { useSyncExternalStore } from 'react'

export interface ViewportMode {
  isMobile: boolean
  isPortrait: boolean
  isTouchOnly: boolean
}

function readViewportMode(): ViewportMode {
  if (typeof window === 'undefined') {
    return { isMobile: false, isPortrait: false, isTouchOnly: false }
  }
  const width = window.innerWidth
  const height = window.innerHeight
  const isMobile = width < 768
  const isPortrait = width < height
  const isTouchOnly =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none)').matches
  return { isMobile, isPortrait, isTouchOnly }
}

let cachedSnapshot: ViewportMode = readViewportMode()
const viewportListeners = new Set<() => void>()
let isSubscribed = false

function notifyViewportChange(): void {
  const next = readViewportMode()
  if (
    next.isMobile === cachedSnapshot.isMobile &&
    next.isPortrait === cachedSnapshot.isPortrait &&
    next.isTouchOnly === cachedSnapshot.isTouchOnly
  ) {
    return
  }
  cachedSnapshot = next
  for (const listener of viewportListeners) {
    listener()
  }
}

function subscribeViewport(listener: () => void): () => void {
  viewportListeners.add(listener)
  if (!isSubscribed && typeof window !== 'undefined') {
    isSubscribed = true
    window.addEventListener('resize', notifyViewportChange, { passive: true })
    window.addEventListener('orientationchange', notifyViewportChange, {
      passive: true,
    })
  }
  return () => {
    viewportListeners.delete(listener)
    if (
      viewportListeners.size === 0 &&
      isSubscribed &&
      typeof window !== 'undefined'
    ) {
      isSubscribed = false
      window.removeEventListener('resize', notifyViewportChange)
      window.removeEventListener('orientationchange', notifyViewportChange)
    }
  }
}

function getViewportSnapshot(): ViewportMode {
  return cachedSnapshot
}

export function useViewportMode(): ViewportMode {
  return useSyncExternalStore(
    subscribeViewport,
    getViewportSnapshot,
    getViewportSnapshot,
  )
}
