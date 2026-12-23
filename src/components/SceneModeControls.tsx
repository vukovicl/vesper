import { ArrowDown, MousePointerClick, Unlock } from 'lucide-react'
import { useBookingStore } from '../store/useBookingStore.ts'
import { scrollToSectionBypassDetent } from '../utils/scrollController.ts'

export function SceneModeControls() {
  const {
    heroTransition,
    is3DActive,
    isSeatView,
    isBookingDrawerOpen,
    isMyBookingsOpen,
    enter3DMode,
    exit3DMode,
  } = useBookingStore()

  const hiddenForOverlay = isSeatView || isBookingDrawerOpen || isMyBookingsOpen
  const showBrowsePill = !hiddenForOverlay && !is3DActive && heroTransition >= 0.85
  const showActiveControls = !hiddenForOverlay && is3DActive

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
        className={`pointer-events-none absolute inset-x-0 bottom-28 z-30 flex justify-center px-4 transition-all duration-300 ease-out sm:bottom-26 ${
          showBrowsePill
            ? 'translate-y-0 opacity-100'
            : 'translate-y-2 opacity-0'
        }`}
      >
        <button
          type="button"
          tabIndex={showBrowsePill ? 0 : -1}
          onClick={() => enter3DMode()}
          className={`flex min-h-8 cursor-pointer items-center gap-2 rounded-full border border-[#C8A26A]/35 bg-[#14110F]/84 px-4 font-mono text-[10px] tracking-[0.16em] text-[#FFF1D6] shadow-[0_10px_32px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all duration-250 ease-out hover:border-[#C8A26A] hover:bg-[#241d18] ${
            showBrowsePill ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <MousePointerClick
            className="h-3.5 w-3.5 text-[#C8A26A]"
            aria-hidden="true"
          />
          <span>DRAG OR CLICK TO EXPLORE 3D · SCROLL TO CONTINUE</span>
        </button>
      </div>

      {/* === INTERACTIVE 3D MODE: Smoothly fading exit & continue-to-menus controls === */}
      <div
        aria-hidden={!showActiveControls}
        className={`pointer-events-none absolute bottom-28 left-4 z-30 flex flex-wrap items-center gap-2 transition-all duration-300 ease-out sm:bottom-26 sm:left-7 xl:bottom-6 xl:left-7 ${
          showActiveControls
            ? 'translate-y-0 opacity-100'
            : 'translate-y-2 opacity-0'
        }`}
      >
        <button
          type="button"
          tabIndex={showActiveControls ? 0 : -1}
          onClick={handleContinueToMenus}
          className={`flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#C8A26A]/35 bg-[#14110F]/86 px-3.5 font-mono text-[10px] tracking-[0.15em] text-[#FFF1D6] shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-250 ease-out hover:border-[#C8A26A] hover:bg-[#2A2420] ${
            showActiveControls ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span>CONTINUE TO MENUS</span>
          <ArrowDown className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
        </button>

        <button
          type="button"
          tabIndex={showActiveControls ? 0 : -1}
          onClick={exit3DMode}
          title="Unlock page scrolling (Esc)"
          className={`flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#C8A26A]/20 bg-[#14110F]/80 px-3 font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0] shadow-[0_12px_36px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all duration-250 ease-out hover:border-[#C8A26A]/45 hover:text-[#F4EFEA] ${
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
