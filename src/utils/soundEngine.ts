import type { AmbienceMode } from '../types/reservation.ts'

/**
 * Self-contained procedural Web Audio API sound engine for VESPER.
 * - Zero external audio assets (no 404s, instant load)
 * - Default OFF / muted on every new page load (autoplay-policy compliant)
 * - 3 warm ambient layers: filtered room noise, harmonic salon drone, micro hearth crackles
 * - Syncs filter tone smoothly (~1.2s) with Golden Hour <-> Candlelight ambience
 * - Subtle interaction micro-sounds active only while audio is enabled
 */
class VesperSoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private roomFilter: BiquadFilterNode | null = null
  private droneFilter: BiquadFilterNode | null = null
  private crackleNoiseBuffer: AudioBuffer | null = null
  private crackleTimer: number | null = null
  private enabled = false
  private ambience: AmbienceMode = 'candlelight'

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (this.ctx) return this.ctx

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return null

    const ctx = new AudioCtx()
    this.ctx = ctx

    // Master output bus (starts silent for smooth 600ms fade-in)
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, ctx.currentTime)
    master.connect(ctx.destination)
    this.masterGain = master

    // === Layer 1: Warm Room Atmosphere (soft brown/pink noise through modulated bandpass) ===
    const sampleRate = ctx.sampleRate
    const bufferLen = sampleRate * 4
    const noiseBuffer = ctx.createBuffer(1, bufferLen, sampleRate)
    const data = noiseBuffer.getChannelData(0)
    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.95 * b2 + white * 0.048
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.45
    }

    const noiseSrc = ctx.createBufferSource()
    noiseSrc.buffer = noiseBuffer
    noiseSrc.loop = true

    const roomFilter = ctx.createBiquadFilter()
    roomFilter.type = 'bandpass'
    roomFilter.frequency.setValueAtTime(
      this.ambience === 'golden-hour' ? 460 : 320,
      ctx.currentTime,
    )
    roomFilter.Q.setValueAtTime(0.75, ctx.currentTime)
    this.roomFilter = roomFilter

    // Slow LFO gently breathing the room bandpass frequency
    const lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(0.085, ctx.currentTime)
    const lfoGain = ctx.createGain()
    lfoGain.gain.setValueAtTime(65, ctx.currentTime)
    lfo.connect(lfoGain)
    lfoGain.connect(roomFilter.frequency)
    lfo.start()

    const roomGain = ctx.createGain()
    roomGain.gain.setValueAtTime(0.11, ctx.currentTime)

    noiseSrc.connect(roomFilter)
    roomFilter.connect(roomGain)
    roomGain.connect(master)
    noiseSrc.start()

    // === Layer 2: Ultra-Subtle Harmonic Salon Drone (110 Hz + 165 Hz warm fifth) ===
    const droneFilter = ctx.createBiquadFilter()
    droneFilter.type = 'lowpass'
    droneFilter.frequency.setValueAtTime(
      this.ambience === 'golden-hour' ? 440 : 310,
      ctx.currentTime,
    )
    droneFilter.Q.setValueAtTime(0.5, ctx.currentTime)
    this.droneFilter = droneFilter

    const droneGain = ctx.createGain()
    droneGain.gain.setValueAtTime(0.018, ctx.currentTime)

    const oscRoot = ctx.createOscillator()
    oscRoot.type = 'sine'
    oscRoot.frequency.setValueAtTime(110, ctx.currentTime)

    const oscFifth = ctx.createOscillator()
    oscFifth.type = 'triangle'
    oscFifth.frequency.setValueAtTime(164.81, ctx.currentTime) // E3 warm fifth

    const fifthGain = ctx.createGain()
    fifthGain.gain.setValueAtTime(0.55, ctx.currentTime)

    oscRoot.connect(droneFilter)
    oscFifth.connect(fifthGain)
    fifthGain.connect(droneFilter)
    droneFilter.connect(droneGain)
    droneGain.connect(master)

    oscRoot.start()
    oscFifth.start()

    // Short burst noise buffer for occasional hearth micro-warmth crackles
    const burstLen = Math.floor(sampleRate * 0.025)
    const burstBuf = ctx.createBuffer(1, burstLen, sampleRate)
    const burstData = burstBuf.getChannelData(0)
    for (let i = 0; i < burstLen; i++) {
      const env = Math.pow(1 - i / burstLen, 2.5)
      burstData[i] = (Math.random() * 2 - 1) * env
    }
    this.crackleNoiseBuffer = burstBuf

    return ctx
  }

  private scheduleNextCrackle(): void {
    if (this.crackleTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.crackleTimer)
      this.crackleTimer = null
    }
    if (!this.enabled || typeof window === 'undefined') return

    const delay = 1900 + Math.random() * 3200
    this.crackleTimer = window.setTimeout(() => {
      this.crackleTimer = null
      if (!this.enabled || !this.ctx || !this.masterGain || !this.crackleNoiseBuffer) {
        return
      }
      if (this.ambience === 'candlelight' && this.ctx.state === 'running') {
        const now = this.ctx.currentTime
        const src = this.ctx.createBufferSource()
        src.buffer = this.crackleNoiseBuffer

        const bp = this.ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(950 + Math.random() * 1100, now)
        bp.Q.setValueAtTime(2.4, now)

        const g = this.ctx.createGain()
        g.gain.setValueAtTime(0.012 + Math.random() * 0.012, now)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.024)

        src.connect(bp)
        bp.connect(g)
        g.connect(this.masterGain)
        src.start(now)
      }
      this.scheduleNextCrackle()
    }, delay)
  }

  public async setEnabled(nextEnabled: boolean): Promise<boolean> {
    this.enabled = nextEnabled

    if (nextEnabled) {
      const ctx = this.ensureContext()
      if (!ctx || !this.masterGain) {
        this.enabled = false
        return false
      }
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }
      const now = ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now,
      )
      this.masterGain.gain.linearRampToValueAtTime(1.0, now + 0.6)
      this.scheduleNextCrackle()
      return true
    }

    if (this.crackleTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.crackleTimer)
      this.crackleTimer = null
    }

    if (this.ctx && this.masterGain) {
      const ctx = this.ctx
      const now = ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now)
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35)
      window.setTimeout(() => {
        if (!this.enabled && ctx.state === 'running') {
          void ctx.suspend()
        }
      }, 380)
    }

    return false
  }

  public setAmbience(mode: AmbienceMode): void {
    this.ambience = mode
    if (!this.ctx || !this.roomFilter || !this.droneFilter) return

    const now = this.ctx.currentTime
    const isGolden = mode === 'golden-hour'
    // Smooth ~1.2s tonal shift matching the 3D lighting transition
    this.roomFilter.frequency.setTargetAtTime(isGolden ? 480 : 310, now, 0.42)
    this.droneFilter.frequency.setTargetAtTime(isGolden ? 460 : 300, now, 0.42)
  }

  public playTableSelect(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    if (this.ctx.state !== 'running') return

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.068)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.065, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.085)
  }

  public playModeSwitch(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    if (this.ctx.state !== 'running') return

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.085)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.04, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.11)
  }

  public playBookingConfirmed(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return
    if (this.ctx.state !== 'running') return

    const now = this.ctx.currentTime
    const freqs = [329.63, 493.88] // Warm E4 + B4 fifth
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.045)

      gain.gain.setValueAtTime(0.0001, now + idx * 0.045)
      gain.gain.linearRampToValueAtTime(0.055, now + idx * 0.045 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.45)

      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(now + idx * 0.045)
      osc.stop(now + idx * 0.045 + 0.48)
    })
  }
}

export const soundEngine = new VesperSoundEngine()
