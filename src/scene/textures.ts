import * as THREE from 'three'
import type { AmbienceMode } from '../types/reservation.ts'

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface ProceduralTextureSet {
  map: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
  bumpMap?: THREE.CanvasTexture
  dispose: () => void
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 8
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Generates smoked-oak herringbone parquet diffuse, roughness, and bump maps.
 */
export function createHerringboneTextures(): ProceduralTextureSet {
  const size = 1024
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')!

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')!

  // Base grout / bevel tone
  cCtx.fillStyle = '#120d0a'
  cCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#d8d8d8'
  rCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#202020'
  bCtx.fillRect(0, 0, size, size)

  const rand = mulberry32(202601)
  const unit = 64 // plank width; plank length = 4 * unit = 256
  const plankW = unit
  const plankL = unit * 4
  const gap = 2

  const drawPlank = (
    x: number,
    y: number,
    w: number,
    h: number,
    horizontal: boolean,
  ) => {
    const shade = rand()
    const baseR = Math.round(33 + shade * 16)
    const baseG = Math.round(24 + shade * 12)
    const baseB = Math.round(18 + shade * 9)

    const px = x + gap / 2
    const py = y + gap / 2
    const pw = w - gap
    const ph = h - gap

    // Color base
    cCtx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`
    cCtx.fillRect(px, py, pw, ph)

    // Subtle wood grain lines
    const grainLines = 18
    for (let i = 0; i < grainLines; i++) {
      const t = (i + rand() * 0.6) / grainLines
      const alpha = 0.05 + rand() * 0.1
      const dark = rand() > 0.45
      cCtx.fillStyle = dark
        ? `rgba(10, 7, 5, ${alpha})`
        : `rgba(82, 60, 42, ${alpha * 0.75})`
      if (horizontal) {
        cCtx.fillRect(px, py + t * ph, pw, 1 + rand() * 1.6)
      } else {
        cCtx.fillRect(px + t * pw, py, 1 + rand() * 1.6, ph)
      }
    }

    // Subtle edge bevel highlight on smoked oak
    cCtx.strokeStyle = 'rgba(110, 82, 56, 0.14)'
    cCtx.lineWidth = 1
    cCtx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1)

    // Roughness (mid-matte satin oak: 120..175)
    const roughVal = Math.round(122 + (1 - shade) * 46)
    rCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`
    rCtx.fillRect(px, py, pw, ph)

    for (let i = 0; i < 10; i++) {
      const t = rand()
      const gv = Math.round(roughVal + (rand() - 0.5) * 28)
      rCtx.fillStyle = `rgba(${gv}, ${gv}, ${gv}, 0.35)`
      if (horizontal) {
        rCtx.fillRect(px, py + t * ph, pw, 2)
      } else {
        rCtx.fillRect(px + t * pw, py, 2, ph)
      }
    }

    // Bump (raised plank face vs recessed seam)
    const bumpVal = Math.round(170 + shade * 35)
    bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`
    bCtx.fillRect(px, py, pw, ph)
  }

  // Tile a true interlocking herringbone weave seamlessly across 1024x1024
  const step = unit
  for (let row = -6; row < size / step + 6; row++) {
    for (let col = -6; col < size / step + 6; col++) {
      if ((row + col) % 2 === 0) {
        const originX = col * step
        const originY = row * step
        if (Math.abs(col - row) % 4 === 0) {
          drawPlank(originX, originY, plankL, plankW, true)
        } else if (Math.abs(col - row) % 4 === 2) {
          drawPlank(originX, originY, plankW, plankL, false)
        }
      }
    }
  }

  // Ensure full coverage via clean alternating classic herringbone columns
  cCtx.save()
  rCtx.save()
  bCtx.save()
  cCtx.fillStyle = '#130e0b'
  cCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#dcdcdc'
  rCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#242424'
  bCtx.fillRect(0, 0, size, size)

  const cell = 64
  const ratio = 4 // 4:1 plank ratio
  const rand2 = mulberry32(88421)
  const drawCleanPlank = (
    x: number,
    y: number,
    w: number,
    h: number,
    horizontal: boolean,
  ) => {
    const shade = rand2()
    const baseR = Math.round(36 + shade * 17)
    const baseG = Math.round(27 + shade * 13)
    const baseB = Math.round(20 + shade * 10)
    const px = x + 1.25
    const py = y + 1.25
    const pw = w - 2.5
    const ph = h - 2.5

    cCtx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`
    cCtx.fillRect(px, py, pw, ph)

    for (let i = 0; i < 16; i++) {
      const t = (i + rand2() * 0.5) / 16
      const alpha = 0.06 + rand2() * 0.1
      cCtx.fillStyle =
        rand2() > 0.42
          ? `rgba(12, 8, 5, ${alpha})`
          : `rgba(92, 68, 48, ${alpha * 0.7})`
      if (horizontal) {
        cCtx.fillRect(px, py + t * ph, pw, 1.3)
      } else {
        cCtx.fillRect(px + t * pw, py, 1.3, ph)
      }
    }

    const roughVal = Math.round(126 + (1 - shade) * 44)
    rCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`
    rCtx.fillRect(px, py, pw, ph)

    const bumpVal = Math.round(175 + shade * 35)
    bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`
    bCtx.fillRect(px, py, pw, ph)
  }

  // Classic 90-degree stepped herringbone tiling (period = ratio * cell = 256 -> divides 1024 cleanly!)
  for (let gx = -ratio; gx < size / cell + ratio; gx++) {
    for (let gy = -ratio; gy < size / cell + ratio; gy++) {
      const phase = (((gx + gy) % ratio) + ratio) % ratio
      if (phase === 0) {
        // Horizontal plank starting at (gx, gy)
        drawCleanPlank(gx * cell, gy * cell, ratio * cell, cell, true)
      }
      if (phase === 2) {
        // Vertical plank starting at (gx, gy)
        drawCleanPlank(gx * cell, gy * cell, cell, ratio * cell, false)
      }
    }
  }
  cCtx.restore()
  rCtx.restore()
  bCtx.restore()

  const map = configureTexture(colorCanvas, 4.5, 3.4, true)
  const roughnessMap = configureTexture(roughCanvas, 4.5, 3.4, false)
  const bumpMap = configureTexture(bumpCanvas, 4.5, 3.4, false)

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose()
      roughnessMap.dispose()
      bumpMap.dispose()
    },
  }
}

/**
 * Generates warm dark architectural travertine / honed plaster textures for walls and dais.
 */
export function createTravertineTextures(): ProceduralTextureSet {
  const size = 512
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')!

  const rand = mulberry32(41902)

  // Warm dark travertine base (#2A2420)
  cCtx.fillStyle = '#2b2520'
  cCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#cfcfcf'
  rCtx.fillRect(0, 0, size, size)

  // Horizontal sedimentary limestone strata
  for (let i = 0; i < 160; i++) {
    const y = rand() * size
    const h = 1 + rand() * 8
    const light = rand() > 0.5
    const alpha = 0.03 + rand() * 0.075
    cCtx.fillStyle = light
      ? `rgba(201, 190, 176, ${alpha})`
      : `rgba(18, 14, 12, ${alpha * 1.4})`
    cCtx.fillRect(0, y, size, h)

    const rv = light ? 218 : 185
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, ${alpha * 2})`
    rCtx.fillRect(0, y, size, h)
  }

  // Subtle stone pores and mineral grain
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size
    const y = rand() * size
    const w = 1 + rand() * 5
    const h = 1 + rand() * 1.5
    const alpha = 0.04 + rand() * 0.08
    cCtx.fillStyle =
      rand() > 0.35
        ? `rgba(14, 11, 9, ${alpha})`
        : `rgba(196, 182, 165, ${alpha * 0.7})`
    cCtx.fillRect(x, y, w, h)
  }

  const map = configureTexture(colorCanvas, 3, 2, true)
  const roughnessMap = configureTexture(roughCanvas, 3, 2, false)

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose()
      roughnessMap.dispose()
    },
  }
}

/**
 * Generates deep obsidian/espresso marble with subtle brushed-gold and ivory calcite veining.
 */
export function createDarkMarbleTextures(): ProceduralTextureSet {
  const width = 1024
  const height = 512
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = width
  colorCanvas.height = height
  const cCtx = colorCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = width
  roughCanvas.height = height
  const rCtx = roughCanvas.getContext('2d')!

  const rand = mulberry32(90210)

  const grad = cCtx.createLinearGradient(0, 0, width, height)
  grad.addColorStop(0, '#14110f')
  grad.addColorStop(0.5, '#1b1613')
  grad.addColorStop(1, '#13100e')
  cCtx.fillStyle = grad
  cCtx.fillRect(0, 0, width, height)

  // Highly polished marble roughness base
  rCtx.fillStyle = '#383838'
  rCtx.fillRect(0, 0, width, height)

  // Soft cloudy stone patches
  for (let i = 0; i < 40; i++) {
    const cx = rand() * width
    const cy = rand() * height
    const rad = 40 + rand() * 130
    const patch = cCtx.createRadialGradient(cx, cy, 4, cx, cy, rad)
    patch.addColorStop(0, 'rgba(54, 44, 37, 0.14)')
    patch.addColorStop(1, 'rgba(20, 17, 15, 0)')
    cCtx.fillStyle = patch
    cCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
  }

  // Organic mineral veins
  for (let v = 0; v < 22; v++) {
    let x = rand() * width
    let y = rand() * height
    let angle = (rand() - 0.5) * 0.7 - 0.25
    const isGold = rand() > 0.55
    const lineW = 0.6 + rand() * 1.9
    const alpha = isGold ? 0.16 + rand() * 0.22 : 0.1 + rand() * 0.16

    cCtx.beginPath()
    cCtx.moveTo(x, y)
    rCtx.beginPath()
    rCtx.moveTo(x, y)

    const steps = 45 + Math.floor(rand() * 45)
    for (let s = 0; s < steps; s++) {
      angle += (rand() - 0.5) * 0.35
      x += Math.cos(angle) * 14
      y += Math.sin(angle) * 10
      cCtx.lineTo(x, y)
      rCtx.lineTo(x, y)
    }

    cCtx.strokeStyle = isGold
      ? `rgba(200, 162, 106, ${alpha})`
      : `rgba(218, 206, 194, ${alpha})`
    cCtx.lineWidth = lineW
    cCtx.stroke()

    rCtx.strokeStyle = `rgba(92, 92, 92, ${alpha * 1.5})`
    rCtx.lineWidth = lineW * 1.5
    rCtx.stroke()
  }

  const map = configureTexture(colorCanvas, 1, 1, true)
  const roughnessMap = configureTexture(roughCanvas, 1, 1, false)

  return {
    map,
    roughnessMap,
    dispose: () => {
      map.dispose()
      roughnessMap.dispose()
    },
  }
}

/**
 * Generates the warm atmospheric dusk/sunset sky backdrop seen behind the 3 arched windows.
 */
export function createWindowSkyTexture(mode: AmbienceMode): THREE.CanvasTexture {
  const width = 512
  const height = 512
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 0, height)
  if (mode === 'golden-hour') {
    grad.addColorStop(0.0, '#1f1929')
    grad.addColorStop(0.28, '#4d2b31')
    grad.addColorStop(0.55, '#a8532f')
    grad.addColorStop(0.76, '#e58e49')
    grad.addColorStop(0.92, '#ffca80')
    grad.addColorStop(1.0, '#d68b4c')
  } else {
    grad.addColorStop(0.0, '#07080f')
    grad.addColorStop(0.32, '#14121d')
    grad.addColorStop(0.62, '#2d1c1d')
    grad.addColorStop(0.82, '#693924')
    grad.addColorStop(0.95, '#b66a35')
    grad.addColorStop(1.0, '#3a2216')
  }

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  // Soft radiant low-horizon glow
  const sunGlow = ctx.createRadialGradient(
    width * 0.52,
    height * (mode === 'golden-hour' ? 0.78 : 0.88),
    12,
    width * 0.52,
    height * (mode === 'golden-hour' ? 0.78 : 0.88),
    width * 0.65,
  )
  sunGlow.addColorStop(
    0,
    mode === 'golden-hour'
      ? 'rgba(255, 224, 168, 0.72)'
      : 'rgba(255, 174, 82, 0.32)',
  )
  sunGlow.addColorStop(1, 'rgba(255, 174, 82, 0)')
  ctx.fillStyle = sunGlow
  ctx.fillRect(0, 0, width, height)

  // Subtle distant city silhouette & warm bokeh lights near bottom horizon
  const rand = mulberry32(mode === 'golden-hour' ? 771 : 772)
  ctx.fillStyle =
    mode === 'golden-hour'
      ? 'rgba(24, 15, 14, 0.42)'
      : 'rgba(10, 8, 9, 0.68)'
  let bx = 0
  while (bx < width) {
    const bw = 22 + rand() * 44
    const bh = 38 + rand() * 68
    ctx.fillRect(bx, height - bh, bw - 3, bh)
    bx += bw
  }

  for (let i = 0; i < 42; i++) {
    const lx = rand() * width
    const ly = height - 10 - rand() * 78
    const lr = 1.5 + rand() * 3.5
    const lg = ctx.createRadialGradient(lx, ly, 0.3, lx, ly, lr * 2.2)
    lg.addColorStop(
      0,
      mode === 'golden-hour'
        ? 'rgba(255, 228, 178, 0.55)'
        : 'rgba(255, 186, 102, 0.75)',
    )
    lg.addColorStop(1, 'rgba(255, 174, 82, 0)')
    ctx.fillStyle = lg
    ctx.beginPath()
    ctx.arc(lx, ly, lr * 2.2, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
