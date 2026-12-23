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
  dispose: () => void
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAnisotropy = 16,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = Math.min(Math.max(maxAnisotropy, 1), 16)
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Generates a 1024x1024 warm dark-walnut herringbone parquet floor texture + smooth satin roughnessMap.
 * Uses continuous smooth wood shading with zero pixel noise or harsh bump edges to eliminate
 * specular aliasing and moire shimmer during camera orbit.
 */
export function createHerringboneTextures(
  maxAnisotropy = 16,
): ProceduralTextureSet {
  const size = 1024
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')!

  // Soft warm walnut mortar seam (never harsh pure black)
  cCtx.fillStyle = '#251a13'
  cCtx.fillRect(0, 0, size, size)
  // Matte seam roughness (~0.82 -> 209)
  rCtx.fillStyle = 'rgb(209, 209, 209)'
  rCtx.fillRect(0, 0, size, size)

  const cell = 64
  const ratio = 4
  const rand = mulberry32(88421)

  const drawPlank = (
    x: number,
    y: number,
    w: number,
    h: number,
    horizontal: boolean,
  ) => {
    const shade = rand()
    // Warm dark walnut centered cleanly around #3A2A20 (58, 42, 32)
    const r0 = Math.round(52 + shade * 18)
    const g0 = Math.round(37 + shade * 13)
    const b0 = Math.round(28 + shade * 10)
    const r1 = Math.round(r0 + 8)
    const g1 = Math.round(g0 + 6)
    const b1 = Math.round(b0 + 4)

    const px = x + 1.5
    const py = y + 1.5
    const pw = w - 3
    const ph = h - 3

    // Smooth continuous wood plank base gradient
    const plankGrad = horizontal
      ? cCtx.createLinearGradient(px, py, px + pw, py)
      : cCtx.createLinearGradient(px, py, px, py + ph)
    plankGrad.addColorStop(0, `rgb(${r0}, ${g0}, ${b0})`)
    plankGrad.addColorStop(0.5, `rgb(${r1}, ${g1}, ${b1})`)
    plankGrad.addColorStop(1, `rgb(${r0}, ${g0}, ${b0})`)
    cCtx.fillStyle = plankGrad
    cCtx.fillRect(px, py, pw, ph)

    // Soft, wide continuous grain bands (no crisp 1px aliasing lines)
    cCtx.save()
    cCtx.beginPath()
    cCtx.rect(px, py, pw, ph)
    cCtx.clip()
    for (let i = 0; i < 6; i++) {
      const bandT = (i + 0.5) / 6
      const alpha = 0.035 + rand() * 0.045
      const lighter = rand() > 0.5
      cCtx.fillStyle = lighter
        ? `rgba(116, 86, 62, ${alpha})`
        : `rgba(28, 19, 13, ${alpha})`
      if (horizontal) {
        const bandH = 6 + rand() * 8
        cCtx.fillRect(px, py + bandT * ph - bandH / 2, pw, bandH)
      } else {
        const bandW = 6 + rand() * 8
        cCtx.fillRect(px + bandT * pw - bandW / 2, py, bandW, ph)
      }
    }
    cCtx.restore()

    // Smooth satin roughness per plank strictly within 0.64..0.75 (rgb 164..192) — zero pixel noise
    const roughVal = Math.round(164 + (1 - shade) * 28)
    const roughGrad = horizontal
      ? rCtx.createLinearGradient(px, py, px + pw, py)
      : rCtx.createLinearGradient(px, py, px, py + ph)
    roughGrad.addColorStop(0, `rgb(${roughVal + 4}, ${roughVal + 4}, ${roughVal + 4})`)
    roughGrad.addColorStop(0.5, `rgb(${roughVal}, ${roughVal}, ${roughVal})`)
    roughGrad.addColorStop(1, `rgb(${roughVal + 4}, ${roughVal + 4}, ${roughVal + 4})`)
    rCtx.fillStyle = roughGrad
    rCtx.fillRect(px, py, pw, ph)
  }

  for (let gx = -ratio; gx < size / cell + ratio; gx++) {
    for (let gy = -ratio; gy < size / cell + ratio; gy++) {
      const phase = (((gx + gy) % ratio) + ratio) % ratio
      if (phase === 0) {
        drawPlank(gx * cell, gy * cell, ratio * cell, cell, true)
      }
      if (phase === 2) {
        drawPlank(gx * cell, gy * cell, cell, ratio * cell, false)
      }
    }
  }

  // Architectural scale repeat (4 x 3) prevents micro-tile compression
  const map = configureTexture(colorCanvas, 4, 3, true, maxAnisotropy)
  const roughnessMap = configureTexture(roughCanvas, 4, 3, false, maxAnisotropy)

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
 * Generates smooth architectural travertine stone textures with mipmap & anisotropic filtering.
 */
export function createTravertineTextures(
  maxAnisotropy = 16,
): ProceduralTextureSet {
  const size = 1024
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')!

  const rand = mulberry32(41902)

  cCtx.fillStyle = '#473d36'
  cCtx.fillRect(0, 0, size, size)
  // Soft matte travertine roughness (~0.78..0.86)
  rCtx.fillStyle = 'rgb(206, 206, 206)'
  rCtx.fillRect(0, 0, size, size)

  // Continuous horizontal sedimentary stone strata
  for (let i = 0; i < 140; i++) {
    const y = rand() * size
    const h = 4 + rand() * 18
    const light = rand() > 0.45
    const alpha = 0.03 + rand() * 0.065
    cCtx.fillStyle = light
      ? `rgba(214, 200, 184, ${alpha})`
      : `rgba(28, 22, 18, ${alpha * 1.15})`
    cCtx.fillRect(0, y, size, h)

    const rv = light ? 216 : 196
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, ${alpha * 1.4})`
    rCtx.fillRect(0, y, size, h)
  }

  const map = configureTexture(colorCanvas, 3, 2, true, maxAnisotropy)
  const roughnessMap = configureTexture(roughCanvas, 3, 2, false, maxAnisotropy)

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
 * Deep charcoal-espresso marble with warm brushed-gold and travertine calcite veins.
 */
export function createDarkMarbleTextures(
  maxAnisotropy = 16,
): ProceduralTextureSet {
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
  grad.addColorStop(0, '#1e1916')
  grad.addColorStop(0.5, '#29221d')
  grad.addColorStop(1, '#1c1714')
  cCtx.fillStyle = grad
  cCtx.fillRect(0, 0, width, height)

  // Smooth honed-to-polished marble roughness (~0.28..0.38)
  rCtx.fillStyle = 'rgb(78, 78, 78)'
  rCtx.fillRect(0, 0, width, height)

  for (let i = 0; i < 40; i++) {
    const cx = rand() * width
    const cy = rand() * height
    const rad = 50 + rand() * 140
    const patch = cCtx.createRadialGradient(cx, cy, 4, cx, cy, rad)
    patch.addColorStop(0, 'rgba(72, 58, 48, 0.18)')
    patch.addColorStop(1, 'rgba(26, 21, 18, 0)')
    cCtx.fillStyle = patch
    cCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
  }

  for (let v = 0; v < 24; v++) {
    let x = rand() * width
    let y = rand() * height
    let angle = (rand() - 0.5) * 0.7 - 0.25
    const isGold = rand() > 0.48
    const lineW = 1.0 + rand() * 2.2
    const alpha = isGold ? 0.2 + rand() * 0.22 : 0.12 + rand() * 0.16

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
      ? `rgba(212, 173, 114, ${alpha})`
      : `rgba(226, 214, 200, ${alpha})`
    cCtx.lineWidth = lineW
    cCtx.stroke()

    rCtx.strokeStyle = `rgba(104, 104, 104, ${alpha * 1.2})`
    rCtx.lineWidth = lineW * 1.4
    rCtx.stroke()
  }

  const map = configureTexture(colorCanvas, 1, 1, true, maxAnisotropy)
  const roughnessMap = configureTexture(roughCanvas, 1, 1, false, maxAnisotropy)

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
 * Generates warm fine-grained walnut wood texture for fine-dining tabletops.
 */
export function createWalnutTableTexture(
  maxAnisotropy = 16,
): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const rand = mulberry32(31415)

  const grad = ctx.createLinearGradient(0, 0, size, size)
  grad.addColorStop(0, '#443125')
  grad.addColorStop(0.5, '#4e382a')
  grad.addColorStop(1, '#3c2a1f')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 90; i++) {
    const y = rand() * size
    const h = 3 + rand() * 7
    const alpha = 0.04 + rand() * 0.09
    ctx.fillStyle =
      rand() > 0.45
        ? `rgba(24, 15, 10, ${alpha})`
        : `rgba(136, 99, 72, ${alpha * 0.75})`
    ctx.fillRect(0, y, size, h)
  }

  return configureTexture(canvas, 1, 1, true, maxAnisotropy)
}

/**
 * Generates warm beige-travertine marble texture for Private Vault & signature tabletops.
 */
export function createTravertineMarbleTexture(
  maxAnisotropy = 16,
): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const rand = mulberry32(55123)

  ctx.fillStyle = '#9c8f7f'
  ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 95; i++) {
    const y = rand() * size
    const h = 3 + rand() * 12
    const alpha = 0.05 + rand() * 0.08
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(228, 218, 204, ${alpha})`
        : `rgba(74, 61, 50, ${alpha})`
    ctx.fillRect(0, y, size, h)
  }

  for (let v = 0; v < 14; v++) {
    let x = rand() * size
    let y = rand() * size
    let angle = (rand() - 0.5) * 0.4
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let s = 0; s < 35; s++) {
      angle += (rand() - 0.5) * 0.25
      x += Math.cos(angle) * 14
      y += Math.sin(angle) * 6
      ctx.lineTo(x, y)
    }
    ctx.strokeStyle = 'rgba(244, 236, 224, 0.2)'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  return configureTexture(canvas, 1, 1, true, maxAnisotropy)
}

/**
 * Soft warm radial glow sprite texture for candle flame halos (zero pointLight FPS cost).
 */
export function createCandleGlowTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const half = size / 2
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half)
  grad.addColorStop(0.0, 'rgba(255, 240, 200, 0.95)')
  grad.addColorStop(0.22, 'rgba(255, 188, 98, 0.55)')
  grad.addColorStop(0.55, 'rgba(255, 146, 56, 0.16)')
  grad.addColorStop(1.0, 'rgba(255, 120, 32, 0.0)')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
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
    grad.addColorStop(0.0, '#261d33')
    grad.addColorStop(0.28, '#5c3438')
    grad.addColorStop(0.55, '#bc5e34')
    grad.addColorStop(0.76, '#ef9c52')
    grad.addColorStop(0.92, '#ffd48f')
    grad.addColorStop(1.0, '#df9352')
  } else {
    grad.addColorStop(0.0, '#0c0e18')
    grad.addColorStop(0.32, '#1b1828')
    grad.addColorStop(0.62, '#3c2424')
    grad.addColorStop(0.82, '#7d4429')
    grad.addColorStop(0.95, '#c8773c')
    grad.addColorStop(1.0, '#462a1b')
  }

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  const sunGlow = ctx.createRadialGradient(
    width * 0.52,
    height * (mode === 'golden-hour' ? 0.78 : 0.87),
    12,
    width * 0.52,
    height * (mode === 'golden-hour' ? 0.78 : 0.87),
    width * 0.68,
  )
  sunGlow.addColorStop(
    0,
    mode === 'golden-hour'
      ? 'rgba(255, 228, 176, 0.78)'
      : 'rgba(255, 180, 92, 0.38)',
  )
  sunGlow.addColorStop(1, 'rgba(255, 174, 82, 0)')
  ctx.fillStyle = sunGlow
  ctx.fillRect(0, 0, width, height)

  const rand = mulberry32(mode === 'golden-hour' ? 771 : 772)
  ctx.fillStyle =
    mode === 'golden-hour'
      ? 'rgba(28, 18, 16, 0.38)'
      : 'rgba(12, 9, 10, 0.62)'
  let bx = 0
  while (bx < width) {
    const bw = 22 + rand() * 44
    const bh = 38 + rand() * 68
    ctx.fillRect(bx, height - bh, bw - 3, bh)
    bx += bw
  }

  for (let i = 0; i < 48; i++) {
    const lx = rand() * width
    const ly = height - 10 - rand() * 78
    const lr = 1.6 + rand() * 3.6
    const lg = ctx.createRadialGradient(lx, ly, 0.3, lx, ly, lr * 2.3)
    lg.addColorStop(
      0,
      mode === 'golden-hour'
        ? 'rgba(255, 232, 184, 0.6)'
        : 'rgba(255, 192, 110, 0.82)',
    )
    lg.addColorStop(1, 'rgba(255, 174, 82, 0)')
    ctx.fillStyle = lg
    ctx.beginPath()
    ctx.arc(lx, ly, lr * 2.3, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
