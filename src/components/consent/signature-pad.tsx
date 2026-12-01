"use client"

import { useEffect, useRef } from "react"
// react-signature-canvas is a class component that forwards SignaturePad's
// instance methods (clear/isEmpty/toDataURL/getSignaturePad) onto its ref.
// signature_pad (its peer) touches window/document, so the importing component
// MUST load this module via next/dynamic({ ssr: false }) — see consent-panel.tsx.
import SignatureCanvas from "react-signature-canvas"
import { Button } from "@/components/ui/button"
import { isMeaningfulSignature, signatureBounds, type Stroke } from "@/lib/signature/strokes"

/**
 * Master switch for on-screen signature capture. When false, every flow that
 * used the pad falls back to print-and-pen: the pad renders a notice and
 * reports "no signature". Set to true to restore pad capture everywhere.
 */
export const SIGNATURE_PAD_ENABLED = false

/**
 * Master switch for on-screen signature capture. When false, every flow that
 * used the pad falls back to print-and-pen: the pad renders a notice and
 * reports "no signature". Set to true to restore pad capture everywhere.
 */
export const SIGNATURE_PAD_ENABLED = false

interface SignaturePadProps {
  onChange: (dataUrl: string | null) => void
  ariaLabel?: string
  /**
   * Rejects drawings that are not a real signature (a dot, a stray drag).
   * A rejected drawing is reported as no signature.
   */
  requireMeaningfulStroke?: boolean
  /** Exports only the area around the drawing, so it prints as large as its box allows. */
  trim?: boolean
  /** Replaces the help line under the pad. */
  hint?: string
}

export function SignaturePad({ onChange, ariaLabel, requireMeaningfulStroke = false, trim = false, hint }: SignaturePadProps) {
  const padRef = useRef<SignatureCanvas | null>(null)
  // The endStroke listener is bound once on mount, so it must read the latest
  // callback and settings through refs rather than the first render's values.
  const onChangeRef = useRef(onChange)
  const optionsRef = useRef({ requireMeaningfulStroke, trim })
  useEffect(() => {
    onChangeRef.current = onChange
    optionsRef.current = { requireMeaningfulStroke, trim }
  }, [onChange, requireMeaningfulStroke, trim])

  function emit() {
    const pad = padRef.current
    if (!pad) return
    const { requireMeaningfulStroke: mustBeReal, trim: trimToDrawing } = optionsRef.current
    // isEmpty() is the validity check: a zero-point canvas is not a signature.
    if (pad.isEmpty()) {
      onChangeRef.current(null)
      return
    }
    const strokes = pad.toData() as unknown as Stroke[]
    if (mustBeReal && !isMeaningfulSignature(strokes)) {
      onChangeRef.current(null)
      return
    }
    onChangeRef.current(trimToDrawing ? trimmedDataUrl(pad.getCanvas(), strokes) : pad.toDataURL("image/png"))
  }

  useEffect(() => {
    const pad = padRef.current?.getSignaturePad()
    if (!pad) return
    // signature_pad 5.x replaced the v4 onEnd option with an endStroke event.
    const handler = () => emit()
    pad.addEventListener("endStroke", handler)
    return () => pad.removeEventListener("endStroke", handler)
    // emit reads everything through refs; bind once on mount.
  }, [])

  function handleClear() {
    padRef.current?.clear()
    onChange(null)
  }

  if (!SIGNATURE_PAD_ENABLED) {
    return (
      <div role="note" className="flex items-start gap-2 rounded-lg border bg-card px-2.5 py-2 text-sm">
        <div className="flex flex-col gap-0.5">
          <span className="font-medium">On-screen signatures are disabled</span>
          <span className="text-muted-foreground">
            Print the form and sign it with a pen. The signature line is left empty for signing.
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        className="relative rounded-lg border border-dashed border-input bg-background p-1"
        aria-label={ariaLabel ?? "Signature pad"}
        role="img"
      >
        <SignatureCanvas
          ref={(el) => {
            padRef.current = el
          }}
          canvasProps={{
            width: 500,
            height: 140,
            className: "w-full h-auto touch-none",
            "aria-label": ariaLabel ?? "Signature pad",
          }}
          clearOnResize={false}
        />
      </div>
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{hint ?? "Sign above with a finger or stylus."}</p>
        <Button type="button" variant="outline" size="sm" onClick={handleClear}>
          Clear
        </Button>
      </div>
    </div>
  )
}

const TRIM_PADDING = 12

/** The drawn area of the canvas only, as a PNG. Falls back to the whole canvas if it cannot be cropped. */
function trimmedDataUrl(canvas: HTMLCanvasElement, strokes: Stroke[]): string {
  const box = signatureBounds(strokes, { width: canvas.width, height: canvas.height }, TRIM_PADDING)
  if (!box || box.width === 0 || box.height === 0) return canvas.toDataURL("image/png")
  const crop = document.createElement("canvas")
  crop.width = box.width
  crop.height = box.height
  crop.getContext("2d")?.drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height)
  return crop.toDataURL("image/png")
}
