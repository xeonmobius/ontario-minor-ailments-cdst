import { EncryptedPDFError, PDFArray, PDFDocument, PDFName, PDFRawStream } from "pdf-lib"

/**
 * The four Ontario ministry MedsCheck forms (2022/11 editions). Each is a
 * dynamic Adobe (XFA) form: its values live in one XML packet ("datasets")
 * inside the PDF. Filling a form means replacing that packet and nothing
 * else — the ministry form itself is never redrawn or altered.
 *
 * Runs entirely client-side. The templates are blank public files; the
 * filled output is the only place the patient's data exists.
 */
export type MedsCheckFormId = "4975-47e" | "4967-47e" | "4968-47e" | "4976-47e"

/** Acknowledgement, Worksheet, Record, Notification — the download order. */
export const MEDSCHECK_FORM_IDS: readonly MedsCheckFormId[] = [
  "4975-47e",
  "4967-47e",
  "4968-47e",
  "4976-47e",
]

/** No patient identifier ever goes in a file name. */
export const MEDSCHECK_FILE_NAMES: Record<MedsCheckFormId, string> = {
  "4975-47e": "medscheck-1-acknowledgement.pdf",
  "4967-47e": "medscheck-2-worksheet.pdf",
  "4968-47e": "medscheck-3-record.pdf",
  "4976-47e": "medscheck-4-notification.pdf",
}

export class MedscheckTemplateError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = "MedscheckTemplateError"
  }
}

export async function loadTemplate(form: MedsCheckFormId): Promise<Uint8Array> {
  const res = await fetch(`/medscheck/${form}.pdf`)
  if (!res.ok) {
    throw new MedscheckTemplateError(`Template ${form} could not be loaded`, res.status)
  }
  return new Uint8Array(await res.arrayBuffer())
}

/** Reads one named packet of the form's XFA stream as text. */
export async function readTemplatePacket(
  template: Uint8Array,
  packet: "template" | "datasets",
): Promise<string> {
  const pdf = await PDFDocument.load(template, { updateMetadata: false })
  const xfa = getXfaArray(pdf)
  return resolvePacketStream(pdf, xfa, findPacket(xfa, packet)).getContentsString()
}

/** Replaces the form's data section with `dataXml` and returns the filled PDF. */
export async function fillTemplate(template: Uint8Array, dataXml: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(template, { updateMetadata: false })
  const xfa = getXfaArray(pdf)
  const index = findPacket(xfa, "datasets")
  const bytes = new TextEncoder().encode(dataXml)
  const stream = pdf.context.register(PDFRawStream.of(pdf.context.obj({ Length: bytes.length }), bytes))
  xfa.set(index + 1, stream)
  return pdf.save()
}

/**
 * True when a template could not be opened because the Ministry encrypted
 * it. Depending on which copy of pdf-lib resolves, the library raises its
 * EncryptedPDFError or a plain Error carrying the same message, so both are
 * recognised.
 */
export function isLockedFormError(error: unknown): boolean {
  if (error instanceof EncryptedPDFError) return true
  return error instanceof Error && /`PDFDocument\.load` is encrypted/.test(error.message)
}

/** Triggers a browser download of a filled form. */
export function downloadFilledForm(bytes: Uint8Array, form: MedsCheckFormId): void {
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = MEDSCHECK_FILE_NAMES[form]
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function getXfaArray(pdf: PDFDocument): PDFArray {
  return pdf.catalog.getOrCreateAcroForm().dict.get(PDFName.of("XFA")) as PDFArray
}

/** The XFA array alternates a packet name and its stream, names at even indices. */
function findPacket(xfa: PDFArray, packet: string): number {
  for (let i = 0; i < xfa.size(); i += 2) {
    if (xfa.get(i).toString().includes(packet)) return i
  }
  throw new MedscheckTemplateError(`XFA packet "${packet}" not found`)
}

/** Array entries are indirect references; the context resolves them to the stream itself. */
function resolvePacketStream(pdf: PDFDocument, xfa: PDFArray, index: number): PDFRawStream {
  const stream = pdf.context.lookup(xfa.get(index + 1))
  if (!(stream instanceof PDFRawStream)) {
    throw new MedscheckTemplateError(`XFA packet at index ${index} is not a stream`)
  }
  return stream
}
