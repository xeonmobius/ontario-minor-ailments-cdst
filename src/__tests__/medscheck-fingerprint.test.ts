import { describe, expect, it } from "vitest"
import { sha256Hex } from "@/lib/medscheck/fingerprint"

describe("sha256Hex", () => {
  it("matches the published SHA-256 test values", async () => {
    expect(await sha256Hex(new Uint8Array(0))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")
    expect(await sha256Hex(new TextEncoder().encode("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
  })

  it("changes when a single byte of the document changes", async () => {
    const a = await sha256Hex(new Uint8Array([1, 2, 3]))
    const b = await sha256Hex(new Uint8Array([1, 2, 4]))
    expect(a).not.toBe(b)
  })
})
