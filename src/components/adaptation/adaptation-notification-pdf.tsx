import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer"
import type { AdaptationData } from "@/types"

const TEAL = "#0f766e"
const DARK = "#1c2b2b"
const MUTED = "#5b6b6b"

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 8.5, fontFamily: "Helvetica", color: DARK, lineHeight: 1.35 },
  title: { fontSize: 12, fontFamily: "Helvetica-Bold", color: TEAL, letterSpacing: 1.2 },
  badge: { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: TEAL, borderWidth: 1, borderColor: TEAL, borderRadius: 2, paddingHorizontal: 5, paddingVertical: 1.5 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  divider: { borderBottomWidth: 1.5, borderBottomColor: TEAL, marginBottom: 8 },
  copyLabel: { fontSize: 7, fontFamily: "Helvetica-Bold", color: TEAL, marginTop: 10, marginBottom: 2 },
  addressBlock: { marginBottom: 4 },
  section: { fontSize: 8, fontFamily: "Helvetica-Bold", color: TEAL, marginTop: 8, marginBottom: 3 },
  row: { flexDirection: "row", marginBottom: 3 },
  label: { fontSize: 7, color: MUTED, width: 110 },
  value: { fontSize: 8.5, fontFamily: "Helvetica-Bold", flex: 1 },
  valuePlain: { fontSize: 8.5, flex: 1 },
  changeLine: { fontSize: 8.5, marginBottom: 2 },
  footerNote: { marginTop: 12, fontSize: 7.5 },
  disclaimer: { marginTop: 10, fontSize: 6.5, color: MUTED, lineHeight: 1.4 },
})

function CopyBlock({ label, name, contact }: { label: string; name: string; contact: string }) {
  return (
    <View>
      <Text style={styles.copyLabel}>{label}</Text>
      <View style={styles.addressBlock}>
        <Text style={styles.value}>{name || "________________________________"}</Text>
        <Text style={styles.valuePlain}>{contact || "________________________________"}</Text>
      </View>
    </View>
  )
}

/**
 * The prescriber notification for an adapted or renewed prescription.
 * OCP requires notifying the original prescriber within a reasonable time
 * (renewals always; adaptations when clinically significant), and the
 * primary care provider too when different. Per the product owner's
 * decision, both copies always print — the PCP block is left for hand
 * entry when no PCP is named in the app.
 */
export function AdaptationNotificationPdf({ data }: { data: AdaptationData }) {
  const { original, patient, decision, notification } = data
  const done =
    decision.serviceType === "adaptation"
      ? "Adapted the prescription"
      : "Renewed the prescription"
  const changes = decision.changes.filter((c) => c.to.trim() !== "" && c.to.trim() !== c.from.trim())
  const rationale = decision.serviceType === "adaptation" ? decision.changeRationale : decision.continuityRationale

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Notification of {decision.serviceType === "adaptation" ? "Adapted" : "Renewed"} Prescription</Text>
          <Text style={styles.badge}>CONFIDENTIAL — PHIPA</Text>
        </View>
        <Text style={{ fontSize: 7, color: MUTED, marginBottom: 4 }}>Date: {data.dateIssued}</Text>
        <View style={styles.divider} />

        <CopyBlock label="Copy — Prescriber" name={notification.prescriberName} contact={notification.prescriberContact} />
        <CopyBlock
          label="Copy — Primary Care Provider"
          name={notification.pcpName}
          contact={notification.pcpContact}
        />

        <Text style={styles.section}>PATIENT</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Name</Text>
          <Text style={styles.value}>{patient.name}</Text>
        </View>

        <Text style={styles.section}>ORIGINAL PRESCRIPTION</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Drug</Text>
          <Text style={styles.value}>{[original.drugName, original.strength, original.dosageForm].filter(Boolean).join(" — ")}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Prescriber</Text>
          <Text style={styles.valuePlain}>
            {original.prescriberName}, written {original.dateWritten}
          </Text>
        </View>

        <Text style={styles.section}>WHAT WAS DONE</Text>
        <Text style={{ fontSize: 8.5, marginBottom: 3 }}>{done}:</Text>
        {decision.serviceType === "adaptation" ? (
          <View style={{ marginBottom: 3 }}>
            {changes.map((c) => (
              <Text key={c.element} style={styles.changeLine}>
                • {c.element}: {c.from} → {c.to}
              </Text>
            ))}
            <Text style={styles.valuePlain}>New directions: {decision.newDirections}</Text>
          </View>
        ) : (
          <View style={{ marginBottom: 3 }}>
            <Text style={styles.changeLine}>
              • Quantity {decision.quantity} ({decision.daysSupply} days supply), {decision.refills ?? 0} refill(s) authorized
            </Text>
          </View>
        )}

        <Text style={styles.section}>RATIONALE AND MONITORING</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Rationale</Text>
          <Text style={styles.valuePlain}>{rationale}</Text>
        </View>
        {decision.guidelinesConsulted ? (
          <View style={styles.row}>
            <Text style={styles.label}>Guidelines consulted</Text>
            <Text style={styles.valuePlain}>{decision.guidelinesConsulted}</Text>
          </View>
        ) : null}
        {decision.labsConsidered ? (
          <View style={styles.row}>
            <Text style={styles.label}>Labs / tests considered</Text>
            <Text style={styles.valuePlain}>{decision.labsConsidered}</Text>
          </View>
        ) : null}
        <View style={styles.row}>
          <Text style={styles.label}>Follow-up plan</Text>
          <Text style={styles.valuePlain}>{decision.monitoringPlan}</Text>
        </View>

        <Text style={styles.footerNote}>
          Delivery: {notification.method === "fax" ? "faxed" : notification.method === "hand" ? "given to the patient for delivery" : "delivered"} to the
          prescriber on {data.dateIssued}. This notification is provided for your records and continuity of care; no
          response is required.
        </Text>
        <Text style={styles.footerNote}>
          Issued by {data.pharmacistName}, OCP Registration No. {data.pharmacistLicense}, {data.pharmacy.name}.
        </Text>
        <Text style={styles.disclaimer}>
          CONFIDENTIAL — Privileged health information under PHIPA. This prescription was adapted or renewed by a
          pharmacist under O. Reg. 256/24. Allergy, drug-interaction, and pregnancy/lactation screening are performed in
          the pharmacy management system and are not duplicated by this notification.
        </Text>
      </Page>
    </Document>
  )
}
