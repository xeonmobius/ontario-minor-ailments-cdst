/**
 * Judgements about what was drawn on a signature pad. Pure functions over
 * the stroke points the pad records, so they can be tested without a canvas.
 */

/** One pen-down-to-pen-up stroke, as the pad records it. */
export interface Stroke {
  points: { x: number; y: number }[]
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

// A real signature is at least this long across, or this tall (an initial).
const MIN_POINTS = 8
const MIN_WIDTH = 40
const MIN_HEIGHT = 24

/**
 * True when the strokes amount to a signature. An empty pad, a dot, or a
 * short accidental drag do not count: the person must actually have drawn.
 */
export function isMeaningfulSignature(strokes: Stroke[]): boolean {
  const points = strokes.flatMap((stroke) => stroke.points ?? [])
  if (points.length < MIN_POINTS) return false
  const box = rawBounds(points)
  if (!box) return false
  return box.width >= MIN_WIDTH || box.height >= MIN_HEIGHT
}

/** The smallest box around every point, padded and kept inside the canvas. Null if nothing was drawn. */
export function signatureBounds(strokes: Stroke[], canvas: { width: number; height: number }, padding: number): Box | null {
  const box = rawBounds(strokes.flatMap((stroke) => stroke.points ?? []))
  if (!box) return null
  const x = Math.max(0, box.x - padding)
  const y = Math.max(0, box.y - padding)
  return {
    x,
    y,
    width: Math.min(canvas.width, box.x + box.width + padding) - x,
    height: Math.min(canvas.height, box.y + box.height + padding) - y,
  }
}

function rawBounds(points: { x: number; y: number }[]): Box | null {
  if (points.length === 0) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const { x, y } of points) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}
