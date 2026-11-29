import { describe, expect, it } from "vitest"
import { isMeaningfulSignature, signatureBounds } from "@/lib/signature/strokes"

const line = (x0: number, y0: number, x1: number, y1: number, steps = 20) =>
  Array.from({ length: steps + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps }))

describe("isMeaningfulSignature", () => {
  it("accepts a drawn stroke of real length", () => {
    expect(isMeaningfulSignature([{ points: line(20, 60, 180, 70) }])).toBe(true)
  })

  it("rejects no strokes", () => {
    expect(isMeaningfulSignature([])).toBe(false)
    expect(isMeaningfulSignature([{ points: [] }])).toBe(false)
  })

  it("rejects a dot or a stray tap", () => {
    expect(isMeaningfulSignature([{ points: [{ x: 100, y: 50 }] }])).toBe(false)
    expect(isMeaningfulSignature([{ points: [{ x: 100, y: 50 }, { x: 101, y: 50 }] }])).toBe(false)
  })

  it("rejects a short accidental drag", () => {
    expect(isMeaningfulSignature([{ points: line(100, 50, 118, 53, 12) }])).toBe(false)
  })

  it("accepts an initial: short but tall", () => {
    expect(isMeaningfulSignature([{ points: line(40, 20, 44, 95) }])).toBe(true)
  })
})

describe("signatureBounds", () => {
  it("surrounds every point with the given padding, and never leaves the canvas", () => {
    expect(signatureBounds([{ points: line(200, 40, 300, 90) }], { width: 600, height: 200 }, 10)).toEqual({
      x: 190,
      y: 30,
      width: 120,
      height: 70,
    })
    expect(signatureBounds([{ points: [{ x: 3, y: 195 }] }], { width: 600, height: 200 }, 10)).toEqual({
      x: 0,
      y: 185,
      width: 13,
      height: 15,
    })
  })

  it("returns null when there is nothing drawn", () => {
    expect(signatureBounds([], { width: 600, height: 200 }, 10)).toBeNull()
  })
})
