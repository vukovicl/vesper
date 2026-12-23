import { ArrowDown, Compass, MousePointerClick, Unlock } from 'lucide-react'
import { useViewportMode } from '../hooks/useViewportMode.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import { scrollToSectionBypassDetent } from '../utils/scrollController.ts'

export function SceneModeControls() {
  const {
    heroTransition,
    is3DActive,
    selectedTableId,
    isSeatView,
    isBookingDrawerOpen,
    isMyBookingsOpen,
    enter3DMode,
    exit3DMode,
  } = useBookingStore()
  const { isMobile, isTouchOnly } = useViewportMode()

  const hiddenForOverlay = isSeatView || isBookingDrawerOpen || isMyBookingsOpen
  const showBrowsePill = !hiddenForOverlay && !is3DActive && heroTransition >= 0.85
  const showActiveControls = !hiddenForOverlay && is3DActive
  const isTouchUi = isMobile || isTouchOnly

  const handleContinueToMenus = () => {
    exit3DMode()
    window.requestAnimationFrame(() => {
      scrollToSectionBypassDetent('menus')
    })
  }

  return (
    <>
      {/* === BROWSE MODE: Smoothly fading invite pill above ZoneNav === */}
      <div
        aria-hidden={!showBrowsePill}
        className={`pointer-events-none absolute inset-x-0 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-4 transition-all duration-300 ease-out sm:bottom-26 ${
          showBrowsePill
            ? 'translate-y-0 opacity-100'
            : 'translate-y-2 opacity-0'
        }`}
      >
        <button
          type="button"
          tabIndex={showBrowsePill ? 0 : -1}
          onClick={() => enter3DMode()}
          className={`flex min-h-8 cursor-pointer items-center gap-2 rounded-full border border-[#C8A26A]/40 bg-[#14110F]/86 px-4 font-mono text-[10px] tracking-[0.16em] text-[#FFF1D6] shadow-[0_10px_32px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all duration-250 ease-out hover:border-[#C8A26A] hover:bg-[#241d18] ${
            showBrowsePill ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {isTouchUi ? (
            <Compass
              className="h-3.5 w-3.5 text-[#C8A26A]"
              aria-hidden="true"
            />
          ) : (
            <MousePointerClick
              className="h-3.5 w-3.5 text-[#C8A26A]"
              aria-hidden="true"
            />
          )}
          <span>
            {isTouchUi
              ? 'EXPLORE IN 3D'
              : 'DRAG OR CLICK TO EXPLORE 3D · SCROLL TO CONTINUE'}
          </span>
        </button>
      </div>

      {/* === INTERACTIVE 3D MODE: Exit & Continue-to-Menus Controls (Never collide with mobile bottom sheet) === */}
      <div
        aria-hidden={!showActiveControls}
        className={`pointer-events-none absolute z-30 flex flex-wrap items-center gap-2 transition-all duration-300 ease-out ${
          isMobile && selectedTableId
            ? 'top-[106px] left-3'
            : 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 sm:bottom-26 sm:left-7 xl:bottom-6 xl:left-7'
        } ${
          showActiveControls
            ? 'translate-y-0 opacity-100'
            : 'translate-y-2 opacity-0'
        }`}
      >
        <button
          type="button"
          tabIndex={showActiveControls ? 0 : -1}
          onClick={handleContinueToMenus}
          className={`flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#C8A26A]/35 bg-[#14110F]/86 px-3 font-mono text-[9.5px] tracking-[0.14em] text-[#FFF1D6] shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-250 ease-out hover:border-[#C8A26A] hover:bg-[#2A2420] sm:min-h-9 sm:px-3.5 sm:text-[10px] sm:tracking-[0.15em] ${
            showActiveControls ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span>{isMobile ? 'MENUS' : 'CONTINUE TO MENUS'}</span>
          <ArrowDown className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
        </button>

        <button
          type="button"
          tabIndex={showActiveControls ? 0 : -1}
          onClick={exit3DMode}
          title="Unlock page scrolling (Esc)"
          className={`flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#C8A26A]/25 bg-[#14110F]/84 px-3 font-mono text-[9.5px] tracking-[0.14em] text-[#C9BEB0] shadow-[0_12px_36px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all duration-250 ease-out hover:border-[#C8A26A]/50 hover:text-[#F4EFEA] sm:min-h-9 sm:text-[10px] ${
            showActiveControls ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <Unlock className="h-3 w-3 text-[#C8A26A]" aria-hidden="true" />
          <span>EXIT 3D</span>
        </button>
      </div>
    </>
  )
}
