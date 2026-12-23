/**
 * Lightweight Edge-Only Scroll Controller for VESPER (`h-[215dvh]` wrapper):
 * - 0 -> 95dvh: 100% free 1:1 Hero -> 3D transition (zero mid-scroll pulling or snapping)
 * - 95dvh -> 115dvh: concise 20dvh plateau at the 3D floor plan before #menus enters
 * - Rule A: gentle ~220ms edge alignment ONLY if user stops within +-8% of floorPlanAnchor
 * - Rule B: overshoot guard ONLY if a single fast fling jumps from above floorPlanAnchor past the 3D section
 * - Instant user priority: any wheel/touch/pointer/scroll-key immediately cancels edge alignment
 */

export const HERO_SCROLL_MULTIPLIER = 0.95
export const PLATEAU_END_MULTIPLIER = 1.15

const EDGE_ZONE_RATIO = 0.15
const EDGE_IDLE_MS = 150
const EDGE_ALIGN_DURATION_MS = 220
const OVERSHOOT_SNAP_DURATION_MS = 260
const OVERSHOOT_ABSORB_MS = 160
const TOP_RESET_Y = 40

const SCROLL_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'PageDown',
  'PageUp',
  ' ',
])

interface ScrollControllerState {
  hasCaughtOvershoot: boolean
  isEdgeAligning: boolean
  isProgrammaticScroll: boolean
  overshootAbsorbUntil: number
  bypassUntil: number
  isTouching: boolean
  lastScrollY: number
  rafId: number | null
  settleTimerId: number | null
}

const ctrl: ScrollControllerState = {
  hasCaughtOvershoot: false,
  isEdgeAligning: false,
  isProgrammaticScroll: false,
  overshootAbsorbUntil: 0,
  bypassUntil: 0,
  isTouching: false,
  lastScrollY: 0,
  rafId: null,
  settleTimerId: null,
}

export function getTransitionDistance(): number {
  if (typeof window === 'undefined') return 1
  return Math.max(1, window.innerHeight * HERO_SCROLL_MULTIPLIER)
}

export function getFloorPlanAnchorY(): number {
  if (typeof window === 'undefined') return 0
  return Math.round(getTransitionDistance())
}

export function getPlateauEndY(): number {
  if (typeof window === 'undefined') return 0
  return Math.round(window.innerHeight * PLATEAU_END_MULTIPLIER)
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function cancelScrollAnimation(): void {
  if (ctrl.rafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(ctrl.rafId)
    ctrl.rafId = null
  }
  ctrl.isEdgeAligning = false
  ctrl.isProgrammaticScroll = false
}

export function cancelPendingSettle(): void {
  if (ctrl.settleTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(ctrl.settleTimerId)
    ctrl.settleTimerId = null
  }
}

/**
 * Smooth cubic ease-out rAF scroller.
 */
export function smoothScrollToY(
  targetY: number,
  durationMs = EDGE_ALIGN_DURATION_MS,
  options?: { isEdgeAlign?: boolean; onDone?: () => void },
): void {
  if (typeof window === 'undefined') return
  cancelScrollAnimation()
  cancelPendingSettle()

  const clampedTarget = Math.max(0, Math.round(targetY))
  const startY = window.scrollY

  if (Math.abs(clampedTarget - startY) <= 2 || prefersReducedMotion()) {
    window.scrollTo({ top: clampedTarget, behavior: 'instant' })
    ctrl.lastScrollY = clampedTarget
    options?.onDone?.()
    return
  }

  ctrl.isProgrammaticScroll = true
  ctrl.isEdgeAligning = Boolean(options?.isEdgeAlign)
  const startTime = performance.now()

  const tick = (now: number) => {
    const t = Math.min(1, (now - startTime) / durationMs)
    const eased = 1 - Math.pow(1 - t, 3)
    const nextY = startY + (clampedTarget - startY) * eased
    window.scrollTo({ top: nextY, behavior: 'instant' })
    ctrl.lastScrollY = nextY

    if (t < 1) {
      ctrl.rafId = window.requestAnimationFrame(tick)
    } else {
      ctrl.rafId = null
      ctrl.isEdgeAligning = false
      ctrl.isProgrammaticScroll = false
      window.scrollTo({ top: clampedTarget, behavior: 'instant' })
      ctrl.lastScrollY = clampedTarget
      options?.onDone?.()
    }
  }

  ctrl.rafId = window.requestAnimationFrame(tick)
}

/**
 * Smoothly aligns to the 3D floor plan anchor when triggered explicitly by a CTA / table click.
 */
export function alignToFloorPlanSmooth(): void {
  if (typeof window === 'undefined') return
  const anchorY = getFloorPlanAnchorY()
  const plateauMaxY = getPlateauEndY()
  ctrl.hasCaughtOvershoot = true
  ctrl.bypassUntil = performance.now() + 480

  if (window.scrollY >= anchorY - 8 && window.scrollY <= plateauMaxY) {
    cancelPendingSettle()
    return
  }
  smoothScrollToY(anchorY, 380)
}

/**
 * Direct navigation to #menus, #spaces, or #visit — completely bypasses edge protection.
 */
export function scrollToSectionBypassDetent(sectionId: string): void {
  if (typeof window === 'undefined') return
  const el = document.getElementById(sectionId)
  if (!el) return

  cancelScrollAnimation()
  cancelPendingSettle()
  ctrl.hasCaughtOvershoot = true
  ctrl.overshootAbsorbUntil = 0
  ctrl.bypassUntil = performance.now() + 950

  const targetY = el.getBoundingClientRect().top + window.scrollY
  smoothScrollToY(targetY, 520)
}

/**
 * Direct navigation back to Hero top without interference.
 */
export function scrollToTopBypassDetent(): void {
  if (typeof window === 'undefined') return
  cancelScrollAnimation()
  cancelPendingSettle()
  ctrl.hasCaughtOvershoot = false
  ctrl.overshootAbsorbUntil = 0
  ctrl.bypassUntil = performance.now() + 800
  smoothScrollToY(0, 440)
}

export interface ScrollControllerCallbacks {
  getGuards: () => {
    is3DActive: boolean
    isDrawerOpen: boolean
  }
  onProgress: (progress: number, scrollY: number) => void
  onWheelInBrowseMode?: (progress: number, scrollY: number) => void
}

/**
 * Attaches the lightweight edge-only scroll controller.
 */
export function attachScrollController(
  callbacks: ScrollControllerCallbacks,
): () => void {
  if (typeof window === 'undefined') return () => { }

  ctrl.lastScrollY = window.scrollY
  ctrl.hasCaughtOvershoot = window.scrollY >= getFloorPlanAnchorY()

  const computeProgress = (y: number): number => {
    const dist = getTransitionDistance()
    return Math.max(0, Math.min(1, y / dist))
  }

  // Rule A: gentle ~220ms edge alignment ONLY inside +-8% around floorPlanAnchor
  const scheduleEdgeAlign = () => {
    cancelPendingSettle()
    const { is3DActive, isDrawerOpen } = callbacks.getGuards()
    if (
      is3DActive ||
      isDrawerOpen ||
      ctrl.isProgrammaticScroll ||
      ctrl.isTouching
    ) {
      return
    }
    const now = performance.now()
    if (now < ctrl.bypassUntil || now < ctrl.overshootAbsorbUntil) {
      return
    }

    const anchorY = getFloorPlanAnchorY()
    const edgeZone = window.innerHeight * EDGE_ZONE_RATIO
    const diff = Math.abs(window.scrollY - anchorY)

    // Strictly do nothing outside the narrow +-8% edge band
    if (diff <= 2 || diff > edgeZone) {
      return
    }

    ctrl.settleTimerId = window.setTimeout(() => {
      ctrl.settleTimerId = null
      const guards = callbacks.getGuards()
      if (
        guards.is3DActive ||
        guards.isDrawerOpen ||
        ctrl.isProgrammaticScroll ||
        ctrl.isTouching
      ) {
        return
      }
      if (performance.now() < ctrl.bypassUntil) return

      const currentAnchor = getFloorPlanAnchorY()
      const currentEdge = window.innerHeight * EDGE_ZONE_RATIO
      const currentDiff = Math.abs(window.scrollY - currentAnchor)
      if (currentDiff > 2 && currentDiff <= currentEdge) {
        smoothScrollToY(currentAnchor, EDGE_ALIGN_DURATION_MS, {
          isEdgeAlign: true,
        })
      }
    }, EDGE_IDLE_MS)
  }

  const cancelEdgeAlignmentForUser = () => {
    cancelPendingSettle()
    if (ctrl.isEdgeAligning) {
      cancelScrollAnimation()
    }
  }

  const handleScroll = () => {
    const y = window.scrollY
    const prevY = ctrl.lastScrollY
    ctrl.lastScrollY = y

    const progress = computeProgress(y)
    callbacks.onProgress(progress, y)

    const { is3DActive, isDrawerOpen } = callbacks.getGuards()
    if (is3DActive || isDrawerOpen) {
      cancelPendingSettle()
      return
    }

    // Reset overshoot flag only when user returns all the way to the top Hero
    if (y < TOP_RESET_Y) {
      ctrl.hasCaughtOvershoot = false
    }

    const now = performance.now()
    if (ctrl.isProgrammaticScroll || now < ctrl.bypassUntil) {
      return
    }

    const anchorY = getFloorPlanAnchorY()
    const bottomEdgeY = getPlateauEndY()

    // Rule B: ONLY catch a single high-velocity fling that leaps from above floorPlanAnchor
    // straight past the entire 3D section into #menus
    if (
      !ctrl.isTouching &&
      !ctrl.hasCaughtOvershoot &&
      prevY < anchorY &&
      y > bottomEdgeY
    ) {
      ctrl.hasCaughtOvershoot = true
      ctrl.overshootAbsorbUntil = now + OVERSHOOT_ABSORB_MS
      smoothScrollToY(anchorY, OVERSHOOT_SNAP_DURATION_MS)
      return
    }

    // Rule A: schedule narrow +-8% edge alignment if user pauses right on the edge
    scheduleEdgeAlign()
  }

  const handleWheel = (e: WheelEvent) => {
    const { is3DActive, isDrawerOpen } = callbacks.getGuards()
    if (is3DActive || isDrawerOpen) return

    const y = window.scrollY
    callbacks.onWheelInBrowseMode?.(computeProgress(y), y)

    const now = performance.now()
    // Minimal ~160ms downward inertia absorb ONLY right after catching a top-to-bottom overshoot
    if (now < ctrl.overshootAbsorbUntil && e.deltaY > 0) {
      e.preventDefault()
      return
    }

    // Immediate user priority: any wheel input cancels an active 220ms edge alignment
    cancelEdgeAlignmentForUser()
  }

  const handleTouchStart = () => {
    ctrl.isTouching = true
    cancelEdgeAlignmentForUser()
  }

  const handleTouchEnd = () => {
    ctrl.isTouching = false
    scheduleEdgeAlign()
  }

  const handlePointerDown = () => {
    cancelEdgeAlignmentForUser()
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (SCROLL_KEYS.has(e.key)) {
      cancelEdgeAlignmentForUser()
    }
  }

  const handleResize = () => {
    const y = window.scrollY
    callbacks.onProgress(computeProgress(y), y)
  }

  // Initial sync
  callbacks.onProgress(computeProgress(window.scrollY), window.scrollY)

  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('wheel', handleWheel, { passive: false })
  window.addEventListener('touchstart', handleTouchStart, { passive: true })
  window.addEventListener('touchend', handleTouchEnd, { passive: true })
  window.addEventListener('touchcancel', handleTouchEnd, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  window.addEventListener('keydown', handleKeyDown, { passive: true })
  window.addEventListener('resize', handleResize, { passive: true })

  return () => {
    cancelScrollAnimation()
    cancelPendingSettle()
    window.removeEventListener('scroll', handleScroll)
    window.removeEventListener('wheel', handleWheel)
    window.removeEventListener('touchstart', handleTouchStart)
    window.removeEventListener('touchend', handleTouchEnd)
    window.removeEventListener('touchcancel', handleTouchEnd)
    window.removeEventListener('pointerdown', handlePointerDown)
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('resize', handleResize)
  }
}
