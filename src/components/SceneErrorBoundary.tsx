import { ArrowDown, RotateCcw, Sparkles } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { scrollToSectionBypassDetent } from '../utils/scrollController.ts'

interface WebGLFallbackCardProps {
  reason?: string
  onReload: () => void
}

export function WebGLFallbackCard({ reason, onReload }: WebGLFallbackCardProps) {
  return (
    <div className="relative flex h-[100dvh] w-full items-center justify-center bg-[#0E0C0B] px-5">
      {/* Subtle warm radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 50% 42%, rgba(200,162,106,0.08) 0%, rgba(14,12,11,0) 70%)',
        }}
      />

      <div className="relative w-full max-w-[460px] rounded-sm border border-[#C8A26A]/25 bg-[#14110F]/95 p-7 text-center shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-9">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8A26A]/70 to-transparent"
        />

        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#C8A26A]/30 bg-[#C8A26A]/10 text-[#C8A26A]">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </div>

        <p className="font-mono text-[10px] tracking-[0.26em] text-[#C8A26A]">
          VESPER · MILAN
        </p>

        <h2 className="mt-2 font-serif text-2xl font-medium tracking-[0.04em] text-[#F4EFEA] sm:text-[28px]">
          Interactive 3D floor plan unavailable on this device
        </h2>

        <p className="mt-3 text-[13px] leading-relaxed text-[#C9BEB0]/80">
          {reason ??
            'Your browser graphics context was interrupted or WebGL acceleration is disabled. You can reload the spatial room or continue directly to our tasting menus below.'}
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onReload}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm bg-[#C8A26A] px-5 py-2.5 font-mono text-[10px] font-medium tracking-[0.2em] text-[#0E0C0B] transition-colors hover:bg-[#d8b47c]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            RELOAD 3D VIEW
          </button>

          <button
            type="button"
            onClick={() => scrollToSectionBypassDetent('menus')}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#C8A26A]/30 bg-[#1B1714] px-5 py-2.5 font-mono text-[10px] tracking-[0.18em] text-[#F4EFEA] transition-colors hover:border-[#C8A26A]/60 hover:bg-[#231D19]"
          >
            RESERVE VIA MENU DOSSIER
            <ArrowDown className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}

interface SceneErrorBoundaryProps {
  children: ReactNode
  onReset?: () => void
}

interface SceneErrorBoundaryState {
  hasError: boolean
}

export class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Gracefully handled by fallback UI without crashing the page
  }

  private handleReload = (): void => {
    this.setState({ hasError: false })
    this.props.onReset?.()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <WebGLFallbackCard onReload={this.handleReload} />
    }
    return this.props.children
  }
}
