/**
 * Lightweight zero-dependency deterministic 21x21 QR-style matrix generator.
 * Includes authentic 7x7 corner finder squares, quiet separators, timing patterns,
 * and deterministic data modules derived from the reservation code.
 */
const QR_SIZE = 21

function hashCodeBits(seed: string): () => number {
  let h = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return () => {
    h |= 0
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) & 1
  }
}

function isInsideFinderWithSeparator(r: number, c: number): boolean {
  const topLeft = r < 8 && c < 8
  const topRight = r < 8 && c >= QR_SIZE - 8
  const bottomLeft = r >= QR_SIZE - 8 && c < 8
  return topLeft || topRight || bottomLeft
}

function stampFinderPattern(
  grid: boolean[][],
  topRow: number,
  leftCol: number,
): void {
  for (let dr = 0; dr < 7; dr++) {
    for (let dc = 0; dc < 7; dc++) {
      const onOuterBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6
      const inInnerCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4
      grid[topRow + dr][leftCol + dc] = onOuterBorder || inInnerCenter
    }
  }
}

export function generateQrMatrix(code: string): boolean[][] {
  const grid: boolean[][] = Array.from({ length: QR_SIZE }, () =>
    Array.from({ length: QR_SIZE }, () => false),
  )

  // 1. Standard 3 corner finder patterns (top-left, top-right, bottom-left)
  stampFinderPattern(grid, 0, 0)
  stampFinderPattern(grid, 0, QR_SIZE - 7)
  stampFinderPattern(grid, QR_SIZE - 7, 0)

  // 2. Timing patterns along row 6 and column 6
  for (let i = 8; i < QR_SIZE - 8; i++) {
    const bit = i % 2 === 0
    grid[6][i] = bit
    grid[i][6] = bit
  }

  // 3. Standard dark module next to bottom-left finder
  grid[QR_SIZE - 8][8] = true

  // 4. Deterministic payload modules derived from the reservation code
  const nextBit = hashCodeBits(`VESPER-QR-${code}`)
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      if (isInsideFinderWithSeparator(r, c)) continue
      if (r === 6 || c === 6) continue
      if (r === QR_SIZE - 8 && c === 8) continue
      // Apply a balanced QR-like mask so visual density stays crisp (~50%)
      const rawBit = nextBit() === 1
      const mask = (r + c) % 3 === 0
      grid[r][c] = rawBit !== mask
    }
  }

  return grid
}
