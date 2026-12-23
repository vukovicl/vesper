import { useEffect } from 'react'
import { BookingDrawer } from './components/BookingDrawer.tsx'
import { HeroOverlay } from './components/HeroOverlay.tsx'
import { MyBookingsDrawer } from './components/MyBookingsDrawer.tsx'
import { PageSections } from './components/PageSections.tsx'
import { SceneModeControls } from './components/SceneModeControls.tsx'
import { TableActionPanel } from './components/TableActionPanel.tsx'
import { ToastBanner } from './components/ToastBanner.tsx'
import { TopBar } from './components/TopBar.tsx'
import { ZoneNav } from './components/ZoneNav.tsx'
import { RestaurantScene } from './scene/RestaurantScene.tsx'
import {
  dragActivationRef,
  lastPointerRef,
} from './scene/interactionBridge.ts'
import {
  bookingActions,
  getBookingState,
  getFloorPlanScrollTargetY,
  useBookingStore,
} from './store/useBookingStore.ts'
import {
  alignToFloorPlanSmooth,
  attachScrollController,
  getPlateauEndY,
} from './utils/scrollController.ts'

export default function App() {
  const { is3DActive } = useBookingStore()

  // 0. Passive global pointer tracker for instant post-scroll HoverResync + gentle post-drag settle
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      lastPointerRef.clientX = e.clientX
      lastPointerRef.clientY = e.clientY
      lastPointerRef.hasMoved = true
    }

    const handlePointerUp = () => {
      if (!dragActivationRef.isDraggingFromBrowse) return
      dragActivationRef.isDraggingFromBrowse = false
      const targetY = getFloorPlanScrollTargetY()
      const plateauMaxY = getPlateauEndY()
      // Only align gently after pointerup if user began dragging slightly outside the plateau
      if (window.scrollY < targetY - 12 || window.scrollY > plateauMaxY + 12) {
        alignToFloorPlanSmooth()
      }
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerup', handlePointerUp, { passive: true })
    window.addEventListener('pointercancel', handlePointerUp, { passive: true })
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [])

  // 1. Edge-Only Scroll Controller (`h-[215dvh]` wrapper, 1:1 Hero scroll, +-8% edge align)
  useEffect(() => {
    const isPastFloorPlan = (scrollY: number): boolean => {
      const menusEl = document.getElementById('menus')
      if (menusEl) {
        return menusEl.getBoundingClientRect().top < window.innerHeight * 0.92
      }
      return scrollY > getPlateauEndY() + 16
    }

    const syncVisibilityAndHover = (progress: number, scrollY: number) => {
      const current = getBookingState()
      const past3D = isPastFloorPlan(scrollY)
      const visible = current.is3DActive || (progress >= 0.9 && !past3D)

      bookingActions.setFloorPlanVisible(visible)

      // Immediately clear hover & cursor the very first millimeter user leaves the 3D floor plan
      if (!current.is3DActive && (progress < 0.92 || past3D)) {
        if (current.hoveredTableId !== null) {
          bookingActions.setHoveredTableId(null)
        } else {
          document.body.style.cursor = 'auto'
        }
      }
    }

    return attachScrollController({
      getGuards: () => {
        const current = getBookingState()
        return {
          is3DActive: current.is3DActive,
          isDrawerOpen: current.isBookingDrawerOpen || current.isMyBookingsOpen,
        }
      },
      onProgress: (progress, scrollY) => {
        bookingActions.setHeroTransition(progress)
        syncVisibilityAndHover(progress, scrollY)
      },
      onWheelInBrowseMode: (progress, scrollY) => {
        syncVisibilityAndHover(progress, scrollY)
      },
    })
  }, [])

  // 2. Smart scroll lock while Interactive 3D Mode is active (waits for smooth scroll arrival, avoids layout shift)
  useEffect(() => {
    if (!is3DActive) {
      document.body.style.overflow = ''
      document.body.style.paddingRight = ''
      return
    }

    let rafId = 0
    let locked = false
    const startTime = performance.now()

    const applyLock = () => {
      if (locked) return
      locked = true
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth
      document.body.style.overflow = 'hidden'
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`
      }
      bookingActions.setHeroTransition(1)
    }

    const waitUntilAligned = () => {
      const targetY = getFloorPlanScrollTargetY()
      const plateauMaxY = getPlateauEndY() + 8
      const y = window.scrollY
      const elapsed = performance.now() - startTime

      // Never yank scroll mid-drag; wait until pointer releases or lock silently if on plateau
      if (y >= targetY - 16 && y <= plateauMaxY) {
        applyLock()
        return
      }
      if (dragActivationRef.isDraggingFromBrowse) {
        rafId = window.requestAnimationFrame(waitUntilAligned)
        return
      }
      if (elapsed >= 700) {
        window.scrollTo({ top: targetY, behavior: 'instant' })
        applyLock()
        return
      }
      rafId = window.requestAnimationFrame(waitUntilAligned)
    }

    waitUntilAligned()

    return () => {
      window.cancelAnimationFrame(rafId)
      document.body.style.overflow = ''
      document.body.style.paddingRight = ''
    }
  }, [is3DActive])

  // 3. Unified Keyboard Shortcuts: Escape hierarchy + ArrowLeft/ArrowRight table stepping
  useEffect(() => {
    const isEditableElement = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false
      const tag = target.tagName
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      )
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const current = getBookingState()

      if (
        (e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
        !isEditableElement(e.target) &&
        current.selectedTableId !== null &&
        !current.isBookingDrawerOpen &&
        !current.isMyBookingsOpen
      ) {
        e.preventDefault()
        bookingActions.stepSelectedTable(e.key === 'ArrowRight' ? 1 : -1)
        return
      }

      if (e.key !== 'Escape') return

      if (current.isBookingDrawerOpen) {
        if (current.activePassReservationId) {
          bookingActions.returnToFloorPlanFromPass()
        } else {
          bookingActions.closeBookingDrawer()
        }
        return
      }

      if (current.isMyBookingsOpen) {
        bookingActions.closeMyBookings()
        return
      }

      if (current.isSeatView) {
        bookingActions.exitSeatView()
        return
      }

      if (current.selectedTableId) {
        bookingActions.backToFloorPlan()
        return
      }

      if (current.is3DActive) {
        bookingActions.exit3DMode()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div id="top" className="relative min-h-screen w-full bg-[#0E0C0B] text-[#F4EFEA]">
      <main>
        {/* === SECTIONS 1 & 2: SEAMLESS HERO -> 3D SPATIAL RESERVATIONS (215dvh COMPACT PLATEAU) === */}
        <section
          id="reserve"
          aria-label="VESPER Hero and Interactive 3D Dining Room"
          className="relative h-[215dvh] w-full"
        >
          <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#0E0C0B]">
            <RestaurantScene />
            <HeroOverlay />
            <TopBar />
            <ToastBanner />
            <TableActionPanel />
            <SceneModeControls />
            <ZoneNav />
          </div>
        </section>

        {/* === SECTIONS 3, 4 & 5: TASTING MENUS, FOUR SPACES, VISIT & FOOTER === */}
        <PageSections />
      </main>

      {/* Fixed Drawers (accessible from Hero, 3D Mode, or anywhere on the page) */}
      <BookingDrawer />
      <MyBookingsDrawer />
    </div>
  )
}
