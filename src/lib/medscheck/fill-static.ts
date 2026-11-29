import { PDFDict, PDFDocument, PDFName, StandardFonts, rgb } from "pdf-lib"
import { STATIC_FIELDS, displayDate, type StaticField } from "./static-forms"
import type { MedsCheckFormId } from "./fill"

/**
 * Fills a static ministry form (plain PDF artwork with no boxes of its
 * own). The boxes are created here, only for fields that have a value, and
 * drawn without a border so the Ministry's own printed lines show through.
 *
 * Entered values are set in blue Times, 12 pt, which is how the Ministry's
 * dynamic forms show typed text. A drawn signature is placed in its box as
 * an image. Text that would not fit is shrunk to a
 * floor of 7 pt rather than left hidden outside its box.
 */
const MINISTRY_FONT_SIZE = 12
const MIN_FONT_SIZE = 7
const INNER_PADDING = 4

export async function fillStaticForm(
  artwork: Uint8Array,
  form: MedsCheckFormId,
  values: Record<string, string>,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(artwork, { updateMetadata: false })
  const fields = STATIC_FIELDS[form as "4975-47e" | "4976-47e"]
  if (!fields) throw new Error(`${form} is not a static ministry form`)
  const page = pdf.getPage(0)
  const pdfForm = pdf.getForm()
  const font = await pdf.embedFont(StandardFonts.TimesRoman)
  const look = { font, textColor: rgb(0, 0, 1), borderWidth: 0, borderColor: undefined, backgroundColor: undefined }

  for (const field of fields) {
    const value = values[field.name]
    if (field.kind === "text") {
      if (value === undefined) continue
      const text = pdfForm.createTextField(field.name)
      if (field.multiline) text.enableMultiline()
      text.addToPage(page, { ...look, ...field.rect })
      const shown = displayDate(value)
      const size = fitFontSize(font, shown, field.rect.width - 4, field.rect.height, Boolean(field.multiline))
      text.setText(shown)
      text.setFontSize(size)
    } else if (field.kind === "signature") {
      // Only an image that came from the signature pad is drawn; anything else leaves the box for a pen.
      if (!value || !value.startsWith("data:image/png;base64,")) continue
      const png = await pdf.embedPng(pngBytes(value))
      // As tall as the ministry box allows, so the signature is as legible as the box permits.
      const side = 3
      const topBottom = 1
      const scale = Math.min((field.rect.width - 2 * side) / png.width, (field.rect.height - 2 * topBottom) / png.height)
      page.drawImage(png, {
        x: field.rect.x + side,
        y: field.rect.y + topBottom,
        width: png.width * scale,
        height: png.height * scale,
      })
    } else if (field.kind === "checkbox") {
      if (value !== "1") continue
      const box = pdfForm.createCheckBox(field.name)
      box.addToPage(page, { ...look, ...field.rect })
      box.check()
    } else {
      if (value === undefined || !field.options.some((o) => o.value === value)) continue
      const group = pdfForm.createRadioGroup(field.name)
      for (const option of field.options) group.addOptionToPage(option.value, page, { ...look, ...option.rect })
      group.select(value)
    }
  }
  // Draw every box's value in the ministry typeface. Done explicitly here, and
  // the library's own save-time redraw is turned off below, because that one
  // would use its default font instead.
  await pdfForm.updateFieldAppearances(font)
  // Register that typeface under the name the boxes' stored default uses, so a
  // viewer that redraws a box finds it.
  pdf.catalog.getOrCreateAcroForm().dict.set(
    PDFName.of("DR"),
    pdf.context.obj({
      Font: { "Times-Roman": { Type: "Font", Subtype: "Type1", BaseFont: "Times-Roman", Encoding: "WinAnsiEncoding" } },
    }),
  )
  for (const widget of pdfForm.getFields().flatMap((f) => f.acroField.getWidgets())) {
    widget.dict.delete(PDFName.of("BS"))
    const mk = widget.dict.get(PDFName.of("MK"))
    if (mk instanceof PDFDict) mk.delete(PDFName.of("BC"))
  }
  return pdf.save({ updateFieldAppearances: false })
}

/** The bytes of a base64 PNG data URL. */
function pngBytes(dataUrl: string): Uint8Array {
  const binary = atob(dataUrl.slice("data:image/png;base64,".length))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

/** The largest size up to 12 pt at which the whole text fits inside its box. */
export function fitFontSize(
  font: { widthOfTextAtSize(text: string, size: number): number; heightAtSize(size: number): number },
  text: string,
  width: number,
  height: number,
  multiline: boolean,
): number {
  const innerWidth = width - INNER_PADDING
  const innerHeight = height - 2
  for (let size = MINISTRY_FONT_SIZE; size >= MIN_FONT_SIZE; size -= 0.5) {
    if (fits(font, text, size, innerWidth, innerHeight, multiline)) return size
  }
  return MIN_FONT_SIZE
}

function fits(
  font: { widthOfTextAtSize(text: string, size: number): number; heightAtSize(size: number): number },
  text: string,
  size: number,
  width: number,
  height: number,
  multiline: boolean,
): boolean {
  const lines = multiline ? wrap(font, text, size, width) : text.split("\n")
  if (!multiline && lines.length > 1) return false
  if (lines.some((line) => font.widthOfTextAtSize(line, size) > width)) return false
  return lines.length * font.heightAtSize(size) <= height
}

function wrap(
  font: { widthOfTextAtSize(text: string, size: number): number },
  text: string,
  size: number,
  width: number,
): string[] {
  const lines: string[] = []
  for (const paragraph of text.split("\n")) {
    let line = ""
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word
      if (line && font.widthOfTextAtSize(candidate, size) > width) {
        lines.push(line)
        line = word
      } else {
        line = candidate
      }
    }
    lines.push(line)
  }
  return lines
}

export type { StaticField }
