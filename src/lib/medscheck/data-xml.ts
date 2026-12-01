/**
 * Builds the XML data section of a dynamic Adobe (XFA) form. This is the
 * only place in the app that turns values into XML, and it escapes every
 * value — a medication name containing "<" must never be able to break
 * the ministry form.
 */
export type DataValue = string | number | DataNode | DataValue[] | null | undefined

export interface DataNode {
  [key: string]: DataValue
}

const XFA_DATASETS_NS = "http://www.xfa.org/schema/xfa-data/1.0/"

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

/**
 * Serialises `root` as the form's data section. Empty strings, null and
 * undefined are omitted, so an unanswered field stays blank on the form
 * instead of being written as an empty element. An array repeats its
 * element name once per item (how the forms model repeating rows).
 *
 * There is deliberately no XML declaration: the packet sits in the middle
 * of the PDF, and a declaration there stops Adobe Reader opening the file.
 */
export function toDataXml(root: DataNode): string {
  const body = Object.entries(root)
    .map(([name, value]) => serialize(name, value))
    .join("")
  return `<xfa:datasets xmlns:xfa="${XFA_DATASETS_NS}"><xfa:data>${body}</xfa:data></xfa:datasets>`
}

function serialize(name: string, value: DataValue): string {
  if (value === null || value === undefined || value === "") return ""
  if (Array.isArray(value)) return value.map((item) => serialize(name, item)).join("")
  const tag = escapeXml(name)
  if (typeof value === "object") {
    const body = Object.entries(value)
      .map(([childName, childValue]) => serialize(childName, childValue))
      .join("")
    return body ? `<${tag}>${body}</${tag}>` : ""
  }
  return `<${tag}>${escapeXml(String(value))}</${tag}>`
}

/** `YYYY-MM-DD` in local time — the format the ministry date fields expect. */
export function todayIsoDate(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
