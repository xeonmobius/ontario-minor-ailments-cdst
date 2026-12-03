import type { ReactNode } from "react"
import { Image, StyleSheet, Text, View } from "@react-pdf/renderer"

export const TEAL = "#1a6b6b"
export const TEAL_LIGHT = "#e6f2f2"
export const DARK = "#1a1a1a"
export const MUTED = "#555555"
export const BORDER = "#cccccc"
export const GREEN = "#2d7d3f"
export const GREEN_LIGHT = "#edf7ed"
export const AMBER = "#8a5a00"
export const AMBER_LIGHT = "#fff7e6"

export const pdfStyles = StyleSheet.create({
  page: {
    padding: 24,
    fontSize: 7.5,
    fontFamily: "Helvetica",
    color: DARK,
    lineHeight: 1.3,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 3,
  },
  title: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: TEAL,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  subtitle: { fontSize: 7, color: MUTED, marginTop: 1 },
  banner: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    backgroundColor: TEAL,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 2,
    marginBottom: 4,
    marginTop: 2,
    alignSelf: "flex-start",
  },
  confidentialBadge: {
    fontSize: 6,
    fontFamily: "Helvetica-Bold",
    color: TEAL,
    borderWidth: 1,
    borderColor: TEAL,
    borderRadius: 2,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  dateText: { fontSize: 7, color: MUTED, marginTop: 2, textAlign: "right" },
  divider: {
    borderBottomWidth: 1.5,
    borderBottomColor: TEAL,
    marginVertical: 4,
  },
  pharmacyBlock: {
    backgroundColor: TEAL_LIGHT,
    padding: 4,
    borderRadius: 2,
    marginBottom: 4,
  },
  pharmacyName: { fontSize: 8, fontFamily: "Helvetica-Bold", color: TEAL },
  pharmacyDetail: { fontSize: 6.5, color: MUTED, marginTop: 1 },
  sectionLabel: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: TEAL,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 2,
    marginTop: 3,
  },
  columns: { flexDirection: "row", gap: 12, marginBottom: 2 },
  col: { flex: 1 },
  fieldRow: { flexDirection: "row", marginBottom: 1 },
  label: { fontFamily: "Helvetica-Bold", fontSize: 7.5, width: 52, color: DARK },
  value: { fontSize: 7.5, flex: 1 },
  checkItem: {
    flexDirection: "row",
    marginBottom: 1,
  },
  bullet: { width: 10, fontSize: 7, fontFamily: "Helvetica-Bold" },
  bulletText: { fontSize: 7, flex: 1 },
  rxTable: {
    borderWidth: 0.5,
    borderColor: BORDER,
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 3,
  },
  rxHeaderRow: { flexDirection: "row", backgroundColor: TEAL },
  rxHeaderCell: {
    flex: 1,
    padding: 2.5,
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  rxDataRow: { flexDirection: "row" },
  rxDataCell: { flex: 1, padding: 2.5, fontSize: 7.5 },
  greenBlock: {
    backgroundColor: GREEN_LIGHT,
    padding: 3,
    borderRadius: 2,
    marginBottom: 3,
  },
  amberBlock: {
    backgroundColor: AMBER_LIGHT,
    padding: 3,
    borderRadius: 2,
    marginBottom: 3,
  },
  notesBlock: {
    backgroundColor: "#f9f9f9",
    padding: 3,
    borderRadius: 2,
    borderWidth: 0.5,
    borderColor: "#eeeeee",
    marginBottom: 3,
  },
  notesTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 6.5,
    marginBottom: 1,
    color: TEAL,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  signatureSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
  },
  signatureBox: { flex: 1, marginRight: 12 },
  patientSignatureBox: { flex: 1 },
  patientSignatureImage: { width: 130, height: 32, objectFit: "contain" },
  signatureLine: {
    borderBottomWidth: 1,
    borderBottomColor: DARK,
    marginBottom: 2,
    height: 20,
  },
  signatureLabel: { fontSize: 6, color: MUTED, fontFamily: "Helvetica-Bold" },
  consentAttestation: { fontSize: 5.5, color: MUTED, marginTop: 2 },
  footerDivider: {
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
    marginTop: 4,
    marginBottom: 2,
  },
  phipaBox: {
    fontSize: 5,
    color: MUTED,
    padding: 2,
    borderWidth: 0.5,
    borderColor: BORDER,
    borderRadius: 2,
  },
  footerText: { fontSize: 5, color: MUTED, textAlign: "center", marginTop: 2 },
})

export function PdfHeader({
  title,
  subtitle,
  meta,
}: {
  title: string
  subtitle?: string
  meta: string[]
}) {
  return (
    <>
      <View style={pdfStyles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={pdfStyles.title}>{title}</Text>
          {subtitle ? <Text style={pdfStyles.subtitle}>{subtitle}</Text> : null}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={pdfStyles.confidentialBadge}>CONFIDENTIAL</Text>
          {meta.map((line) => (
            <Text key={line} style={pdfStyles.dateText}>
              {line}
            </Text>
          ))}
        </View>
      </View>
      <View style={pdfStyles.divider} />
    </>
  )
}

export function PdfBanner({ children }: { children: ReactNode }) {
  return <Text style={pdfStyles.banner}>{children}</Text>
}

export function PharmacyBlock({
  name,
  addressLine,
  phone,
  fax,
  pharmacistName,
  licenseLabel,
  license,
}: {
  name?: string | null
  addressLine?: string | null
  phone?: string | null
  fax?: string | null
  pharmacistName?: string | null
  licenseLabel: string
  license?: string | null
}) {
  return (
    <View style={pdfStyles.pharmacyBlock}>
      <Text style={pdfStyles.pharmacyName}>{name || "Pharmacy Name"}</Text>
      <Text style={pdfStyles.pharmacyDetail}>
        {addressLine || "—"} | Ph: {phone || "—"} | Fax: {fax || "—"}
      </Text>
      <Text style={pdfStyles.pharmacyDetail}>
        {pharmacistName || "—"} | {licenseLabel}: {license || "—"}
      </Text>
    </View>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={pdfStyles.sectionLabel}>{children}</Text>
}

export function Columns({ children }: { children: ReactNode }) {
  return <View style={pdfStyles.columns}>{children}</View>
}

export function Col({ children }: { children: ReactNode }) {
  return <View style={pdfStyles.col}>{children}</View>
}

export function Field({
  label,
  value,
  labelWidth = 52,
}: {
  label: string
  value?: string | null
  labelWidth?: number
}) {
  if (!value) return null
  return (
    <View style={pdfStyles.fieldRow}>
      <Text style={[pdfStyles.label, { width: labelWidth }]}>{label}</Text>
      <Text style={pdfStyles.value}>{value}</Text>
    </View>
  )
}

export function PdfTable({
  headers,
  rows,
  flex,
}: {
  headers: string[]
  rows: string[][]
  flex?: number[]
}) {
  return (
    <View style={pdfStyles.rxTable}>
      <View style={pdfStyles.rxHeaderRow}>
        {headers.map((header, i) => (
          <Text
            key={header}
            style={[pdfStyles.rxHeaderCell, flex?.[i] ? { flex: flex[i] } : {}]}
          >
            {header}
          </Text>
        ))}
      </View>
      {rows.map((row, rIdx) => (
        <View key={rIdx} style={pdfStyles.rxDataRow}>
          {row.map((cell, cIdx) => (
            <Text
              key={cIdx}
              style={[pdfStyles.rxDataCell, flex?.[cIdx] ? { flex: flex[cIdx] } : {}]}
            >
              {cell}
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
}

export function NoteBlock({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <View style={pdfStyles.notesBlock}>
      <Text style={pdfStyles.notesTitle}>{title}</Text>
      <Text style={{ fontSize: 7 }}>{children}</Text>
    </View>
  )
}

export function CheckList({
  items,
  tone,
}: {
  items: string[]
  tone: "green" | "amber"
}) {
  const blockStyle = tone === "amber" ? pdfStyles.amberBlock : pdfStyles.greenBlock
  const bulletColor = tone === "amber" ? AMBER : GREEN
  const symbol = tone === "amber" ? "!" : "✓"

  return (
    <View style={blockStyle}>
      {items.map((item) => (
        <View key={item} style={pdfStyles.checkItem}>
          <Text style={[pdfStyles.bullet, { color: bulletColor }]}>{symbol}</Text>
          <Text style={pdfStyles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  )
}

export interface SigSpec {
  title: string
  label: string
  imageUrl?: string | null
  note?: string
}

export function SignatureRow({ left, right }: { left: SigSpec; right: SigSpec }) {
  return (
    <View style={pdfStyles.signatureSection}>
      <View style={pdfStyles.signatureBox}>
        <Text style={[pdfStyles.sectionLabel, { marginTop: 0 }]}>{left.title}</Text>
        {left.imageUrl ? (
          // eslint-disable-next-line jsx-a11y/alt-text
          <Image src={left.imageUrl} style={pdfStyles.patientSignatureImage} />
        ) : (
          <View style={pdfStyles.signatureLine} />
        )}
        <Text style={pdfStyles.signatureLabel}>{left.label}</Text>
        {left.note ? <Text style={pdfStyles.consentAttestation}>{left.note}</Text> : null}
      </View>
      <View style={pdfStyles.patientSignatureBox}>
        <Text style={[pdfStyles.sectionLabel, { marginTop: 0 }]}>{right.title}</Text>
        {right.imageUrl ? (
          // eslint-disable-next-line jsx-a11y/alt-text
          <Image src={right.imageUrl} style={pdfStyles.patientSignatureImage} />
        ) : (
          <View style={pdfStyles.signatureLine} />
        )}
        <Text style={pdfStyles.signatureLabel}>{right.label}</Text>
        {right.note ? <Text style={pdfStyles.consentAttestation}>{right.note}</Text> : null}
      </View>
    </View>
  )
}

export function PhipaFooter({
  text,
  consentLine,
  footer,
}: {
  text: string
  consentLine?: string | null
  footer: string
}) {
  return (
    <>
      <View style={pdfStyles.footerDivider} />
      <View style={pdfStyles.phipaBox}>
        <Text>{text}</Text>
        {consentLine ? (
          <Text style={pdfStyles.consentAttestation}>{consentLine}</Text>
        ) : null}
      </View>
      <Text style={pdfStyles.footerText}>{footer}</Text>
    </>
  )
}
