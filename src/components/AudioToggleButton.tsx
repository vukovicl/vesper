import { VolumeX } from 'lucide-react'
import { useBookingStore } from '../store/useBookingStore.ts'

interface AudioToggleButtonProps {
  compact?: boolean
}

export function AudioToggleButton({ compact = false }: AudioToggleButtonProps) {
  const { isAudioEnabled, toggleAudio } = useBookingStore()

  return (
    <button
      type="button"
      onClick={toggleAudio}
      aria-pressed={isAudioEnabled}
      aria-label={isAudioEnabled ? 'Mute ambient room sound' : 'Enable ambient room sound'}
      title={isAudioEnabled ? 'Mute room ambience' : 'Play warm room ambience'}
      className={`flex min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full border backdrop-blur-md transition-all duration-250 ease-out ${
        compact ? 'h-8 w-8 px-0' : 'px-3'
      } ${
        isAudioEnabled
          ? 'border-[#C8A26A]/60 bg-[#C8A26A]/18 text-[#FFF1D6]'
          : 'border-[#C8A26A]/22 bg-[#14110F]/80 text-[#C9BEB0] hover:border-[#C8A26A]/50 hover:text-[#F4EFEA]'
      }`}
    >
      {isAudioEnabled ? (
        <span
          aria-hidden="true"
          className="flex h-3.5 items-end gap-[2px]"
        >
          <span className="vesper-eq-bar vesper-eq-bar-1 w-[2px] rounded-full bg-[#C8A26A]" />
          <span className="vesper-eq-bar vesper-eq-bar-2 w-[2px] rounded-full bg-[#FFAE52]" />
          <span className="vesper-eq-bar vesper-eq-bar-3 w-[2px] rounded-full bg-[#C8A26A]" />
        </span>
      ) : (
        <VolumeX className="h-3.5 w-3.5 text-[#C9BEB0]/80" aria-hidden="true" />
      )}
      {!compact && (
        <span className="hidden font-mono text-[9.5px] tracking-[0.14em] sm:inline">
          {isAudioEnabled ? 'SOUND ON' : 'SOUND'}
        </span>
      )}
    </button>
  )
}
