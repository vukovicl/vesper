import { ArrowDown, BookmarkCheck, Compass } from 'lucide-react'
import { useBookingStore } from '../store/useBookingStore.ts'
import {
  scrollToSectionBypassDetent,
  scrollToTopBypassDetent,
} from '../utils/scrollController.ts'
import { AudioToggleButton } from './AudioToggleButton.tsx'

export function HeroOverlay() {
  const {
    heroTransition,
    is3DActive,
    userReservations,
    enter3DMode,
    openMyBookings,
  } = useBookingStore()

  // Vignette smoothly dissolves from 0.68 -> 0 as the user scrolls into the 3D room
  const vignetteOpacity = is3DActive
    ? 0
    : Math.max(0, 0.68 * (1 - heroTransition / 0.88))

  // Editorial hero fades and drifts slightly upward across heroTransition 0 -> 0.45
  const heroProgress = is3DActive ? 1 : Math.min(1, heroTransition / 0.45)
  const contentOpacity = Math.max(0, 1 - heroProgress)
  const translateY = -heroProgress * 32
  const interactive = !is3DActive && heroTransition < 0.42

  const scrollToSection = (id: string) => {
    scrollToSectionBypassDetent(id)
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between"
      aria-hidden={!interactive}
    >
      {/* Atmospheric Vignette Gradient over live 3D scene */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0C0B]/85 via-[#0E0C0B]/40 to-[#0E0C0B]/90 transition-opacity duration-150"
        style={{ opacity: vignetteOpacity }}
      />

      {/* Minimal Editorial Site Navigation */}
      <div
        className={`relative z-10 flex items-center justify-between gap-4 px-5 py-5 transition-opacity duration-150 sm:px-9 sm:py-6 ${
          interactive ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        style={{
          opacity: contentOpacity,
          transform: `translateY(${translateY * 0.4}px)`,
        }}
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault()
            scrollToTopBypassDetent()
          }}
          className="font-serif text-[22px] font-medium tracking-[0.28em] text-[#F4EFEA] transition-opacity hover:opacity-85 sm:text-[26px]"
        >
          VESPER
        </a>

        <nav
          aria-label="Primary site"
          className="hidden items-center gap-7 font-mono text-[10px] tracking-[0.22em] text-[#D8CEC2] md:flex"
        >
          <button
            type="button"
            onClick={() => enter3DMode()}
            className="cursor-pointer transition-colors hover:text-[#C8A26A]"
          >
            RESERVE
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('menus')}
            className="cursor-pointer transition-colors hover:text-[#C8A26A]"
          >
            MENUS
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('spaces')}
            className="cursor-pointer transition-colors hover:text-[#C8A26A]"
          >
            SPACES
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('visit')}
            className="cursor-pointer transition-colors hover:text-[#C8A26A]"
          >
            VISIT
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <AudioToggleButton compact />

          {userReservations.length > 0 && (
            <button
              type="button"
              onClick={openMyBookings}
              className="flex min-h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C8A26A]/45 bg-[#161210]/80 px-2.5 font-mono text-[10px] tracking-[0.14em] text-[#FFF1D6] backdrop-blur-md transition-colors hover:border-[#C8A26A] hover:bg-[#C8A26A] hover:text-[#0E0C0B] sm:min-h-9 sm:px-3.5"
            >
              <BookmarkCheck
                className="h-3.5 w-3.5 text-[#C8A26A]"
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                BOOKINGS ({userReservations.length})
              </span>
              <span className="sm:hidden">{userReservations.length}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => enter3DMode()}
            className="min-h-8 cursor-pointer whitespace-nowrap rounded-full border border-[#C8A26A]/65 bg-[#C8A26A]/18 px-3 font-mono text-[10px] font-medium tracking-[0.16em] text-[#FFF1D6] backdrop-blur-md transition-colors hover:bg-[#C8A26A] hover:text-[#0E0C0B] sm:min-h-9 sm:px-4 sm:tracking-[0.18em]"
          >
            BOOK A TABLE
          </button>
        </div>
      </div>

      {/* Central Editorial Hero Block */}
      <div
        className={`relative z-10 mx-auto flex max-w-3xl flex-col items-center px-6 text-center transition-opacity duration-150 ${
          interactive ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        style={{
          opacity: contentOpacity,
          transform: `translateY(${translateY}px)`,
        }}
      >
        <p className="font-mono text-[10px] tracking-[0.32em] text-[#C8A26A] sm:text-[11px]">
          MILAN · ARCHITECTURAL FINE DINING
        </p>

        <h1 className="mt-4 font-serif text-[64px] font-normal leading-[0.95] tracking-[0.26em] text-[#F4EFEA] sm:text-[96px] md:text-[112px]">
          VESPER
        </h1>

        <p className="mt-5 max-w-xl font-serif text-[20px] italic leading-relaxed text-[#E5DCD2] sm:text-[24px]">
          “An intimate study of fire, stone, and seasonal gastronomy.”
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => enter3DMode()}
            className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full bg-[#C8A26A] px-7 font-mono text-[11px] font-medium tracking-[0.18em] text-[#0E0C0B] shadow-[0_0_36px_rgba(200,162,106,0.35)] transition-all hover:bg-[#d8b47c]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>EXPLORE &amp; RESERVE IN 3D</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('menus')}
            className="flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-[#C8A26A]/45 bg-[#14110F]/65 px-7 font-mono text-[11px] tracking-[0.18em] text-[#F4EFEA] backdrop-blur-md transition-colors hover:border-[#C8A26A] hover:bg-[#2A2420]/80"
          >
            <span>VIEW TASTING MENUS</span>
          </button>
        </div>
      </div>

      {/* Bottom Animated Scroll Cue */}
      <div
        className={`relative z-10 flex justify-center pb-8 transition-opacity duration-150 ${
          interactive ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        style={{
          opacity: contentOpacity,
          transform: `translateY(${translateY * 0.5}px)`,
        }}
      >
        <button
          type="button"
          onClick={() => enter3DMode()}
          className="group flex cursor-pointer flex-col items-center gap-2 font-mono text-[10px] tracking-[0.26em] text-[#D8CEC2]/85 transition-colors hover:text-[#FFF1D6]"
        >
          <span>SCROLL TO ENTER THE DINING ROOM</span>
          <ArrowDown
            className="h-4 w-4 animate-bounce text-[#C8A26A]"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  )
}
