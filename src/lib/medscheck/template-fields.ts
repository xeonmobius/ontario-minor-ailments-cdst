export interface TemplateField {
  /** Dotted element names below `form1`, as the form's data section expects them. */
  path: string
  name: string
  readOnly: boolean
}

const CONTAINERS = ["subform", "exclGroup", "pageArea"]

/**
 * Lists every data-fillable field in an XFA template packet. A field is
 * data-fillable unless it is a button or explicitly `bind match="none"`.
 * Unnamed wrappers add no path segment: their children bind directly
 * under the nearest named parent. Page areas add none either. A named exclGroup is itself the value
 * (a radio-style choice), so it is listed as one field.
 *
 * Uses a tag stack rather than an XML parser so it runs in Node and the
 * browser alike.
 */
export function listDataFields(templateXml: string): TemplateField[] {
  const fields: TemplateField[] = []
  // One entry per open container, named or not, so closing tags stay balanced.
  const stack: (string | null)[] = []
  const pathOf = (name: string) => [...stack.filter((s): s is string => s !== null), name].join(".")
  const tag = /<(\/)?(subform|exclGroup|field|pageArea)\b([^>]*?)(\/?)>/g
  let match: RegExpExecArray | null
  while ((match = tag.exec(templateXml))) {
    const [, closing, kind, attrs, selfClosing] = match
    if (closing) {
      if (CONTAINERS.includes(kind)) stack.pop()
      continue
    }
    const name = /\bname="([^"]+)"/.exec(attrs)?.[1]
    if (kind === "field") {
      if (name) {
        const body = templateXml.slice(match.index, templateXml.indexOf("</field", match.index))
        const ui = /<ui\s*>\s*<(\w+)/.exec(body)?.[1]
        const bound = !/<bind match="none"/.test(body)
        if (ui !== "button" && bound) {
          fields.push({ path: pathOf(name), name, readOnly: /\baccess="readOnly"/.test(attrs) })
        }
      }
      continue
    }
    if (name && kind === "exclGroup") {
      fields.push({ path: pathOf(name), name, readOnly: /\baccess="readOnly"/.test(attrs) })
    }
    // A page area is layout, not data: its fields belong to the enclosing form scope.
    if (!selfClosing && kind !== "pageArea") stack.push(name ?? null)
  }
  // Paths are relative to the form root.
  return fields.map((f) => ({ ...f, path: f.path.replace(/^form1\./, "") }))
}
