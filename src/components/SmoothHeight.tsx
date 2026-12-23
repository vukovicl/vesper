import { type ReactNode, useLayoutEffect, useRef } from 'react'

export interface SmoothHeightProps {
  children: ReactNode
  /** Transition duration in milliseconds (default: 380) */
  durationMs?: number
  /** Optional classes on the outer overflow-hidden height container */
  className?: string
  /** Optional classes on the inner flow-root measured wrapper */
  innerClassName?: string
}

/**
 * Reusable zero-dependency height animator powered by ResizeObserver.
 * - Uses `flow-root` on the inner container so child margins never collapse outside measurement.
 * - Sets initial height synchronously before first paint with `transition: none` (zero 0 -> H jump).
 * - Tracks width changes and bypasses transition on responsive window resizes for crisp zero-lag reflow.
 * - Honors `prefers-reduced-motion`.
 * - Important: put animated `key` props on children INSIDE `<SmoothHeight>`, never on `<SmoothHeight>` itself.
 */
export function SmoothHeight({
  children,
  durationMs = 380,
  className = '',
  innerClassName = '',
}: SmoothHeightProps) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const initializedRef = useRef(false)
  const prevWidthRef = useRef<number | null>(null)
  const prevHeightRef = useRef<number | null>(null)

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return

    const prefersReducedMotion = () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const measureAndApply = (allowTransition: boolean) => {
      const rect = inner.getBoundingClientRect()
      const nextHeight = rect.height
      const nextWidth = rect.width

      if (!initializedRef.current) {
        initializedRef.current = true
        prevWidthRef.current = nextWidth
        prevHeightRef.current = nextHeight
        outer.style.transition = 'none'
        outer.style.height = `${nextHeight}px`
        return
      }

      const prevWidth = prevWidthRef.current
      const prevHeight = prevHeightRef.current
      const widthChanged =
        prevWidth !== null && Math.abs(nextWidth - prevWidth) > 0.5
      const heightChanged =
        prevHeight === null || Math.abs(nextHeight - prevHeight) > 0.5

      prevWidthRef.current = nextWidth
      prevHeightRef.current = nextHeight

      if (!heightChanged) return

      if (!allowTransition || widthChanged || prefersReducedMotion()) {
        outer.style.transition = 'none'
        outer.style.height = `${nextHeight}px`
      } else {
        outer.style.transition = `height ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
        outer.style.height = `${nextHeight}px`
      }
    }

    // Initial synchronous lock before browser paint (zero 0 -> H flash)
    measureAndApply(false)

    if (typeof ResizeObserver === 'undefined') {
      outer.style.height = 'auto'
      return
    }

    const observer = new ResizeObserver(() => {
      measureAndApply(true)
    })
    observer.observe(inner)

    return () => {
      observer.disconnect()
    }
  }, [durationMs])

  return (
    <div
      ref={outerRef}
      className={`overflow-hidden will-change-[height] ${className}`}
    >
      <div ref={innerRef} className={`flow-root ${innerClassName}`}>
        {children}
      </div>
    </div>
  )
}
