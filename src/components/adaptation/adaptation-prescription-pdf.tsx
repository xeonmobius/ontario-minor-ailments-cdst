import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer"
import type { AdaptationData } from "@/types"

const TEAL = "#0f766e"
const DARK = "#1c2b2b"
const MUTED = "#5b6b6b"

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 8.5, fontFamily: "Helvetica", color: DARK, lineHeight: 1.35 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  title: { fontSize: 14, fontFamily: "Helvetica-Bold", color: TEAL, letterSpacing: 1.2 },
  badge: { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: TEAL, borderWidth: 1, borderColor: TEAL, borderRadius: 2, paddingHorizontal: 5, paddingVertical: 1.5 },
  divider: { borderBottomWidth: 1.5, borderBottomColor: TEAL, marginBottom: 8 },
  subtitle: { fontSize: 7, color: MUTED, marginTop: 1, marginBottom: 4 },
  section: { fontSize: 8, fontFamily: "Helvetica-Bold", color: TEAL, marginTop: 8, marginBottom: 3 },
  row: { flexDirection: "row", marginBottom: 3 },
  label: { fontSize: 7, color: MUTED, width: 110 },
  value: { fontSize: 8.5, fontFamily: "Helvetica-Bold", flex: 1 },
  valuePlain: { fontSize: 8.5, flex: 1 },
  changeLine: { fontSize: 8.5, marginBottom: 2 },
  arrow: { color: TEAL, fontFamily: "Helvetica-Bold" },
  signatureLine: { marginTop: 24, borderTopWidth: 1, borderTopColor: DARK, width: 240, paddingTop: 3, fontSize: 7, color: MUTED },
  disclaimer: { marginTop: 14, fontSize: 6.5, color: MUTED, lineHeight: 1.4 },
})

/**
 * The new prescription document for an adapted or renewed prescription.
 * The pharmacist becomes the prescriber, so the document carries every
 * element OCP requires on a prescription (patient, drug, directions, the
 * issuing pharmacist's College number) and is signed by pen.
 */
export function AdaptationPrescriptionPdf({ data }: { data: AdaptationData }) {
  const { original, patient, decision, notification, pharmacy } = data
  const heading = decision.serviceType === "adaptation" ? "Adapted Prescription" : "Renewed Prescription"
  const originalTotal = original.originalQuantity + original.refills
  const changes = decision.changes.filter((c) => c.to.trim() !== "" && c.to.trim() !== c.from.trim())

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{heading}</Text>
          <Text style={styles.badge}>CONFIDENTIAL — PHIPA</Text>
        </View>
        <Text style={styles.subtitle}>
          Issued {decision.serviceType === "adaptation" ? "as an adaptation of" : "as a renewal of"} the prescription
          written by {original.prescriberName} on {original.dateWritten}.
        </Text>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>Date issued</Text>
          <Text style={styles.valuePlain}>{data.dateIssued}</Text>
        </View>

        <Text style={styles.section}>PATIENT</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Name</Text>
          <Text style={styles.value}>{patient.name}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Address</Text>
          <Text style={styles.valuePlain}>{[patient.address, patient.city, patient.province, patient.postalCode].filter(Boolean).join(", ")}</Text>
        </View>

        <Text style={styles.section}>DRUG</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Drug</Text>
          <Text style={styles.value}>{original.drugName}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Strength / form</Text>
          <Text style={styles.valuePlain}>{[original.strength, original.dosageForm].filter(Boolean).join(" — ")}</Text>
        </View>
        {decision.serviceType === "adaptation" ? (
          <View>
            <View style={styles.row}>
              <Text style={styles.label}>Changes</Text>
              <View style={styles.valuePlain}>
                {changes.map((c) => (
                  <Text key={c.element} style={styles.changeLine}>
                    {c.element}: {c.from} <Text style={styles.arrow}>→</Text> {c.to}
                  </Text>
                ))}
              </View>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Directions</Text>
              <Text style={styles.value}>{decision.newDirections}</Text>
            </View>
          </View>
        ) : (
          <View>
            <View style={styles.row}>
              <Text style={styles.label}>Quantity</Text>
              <Text style={styles.valuePlain}>
                {decision.quantity} ({decision.daysSupply} days supply)
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Refills</Text>
              <Text style={styles.valuePlain}>{decision.refills ?? 0}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Directions</Text>
              <Text style={styles.value}>{original.frequency ? `${original.dose} ${original.frequency}`.trim() : original.dose}</Text>
            </View>
          </View>
        )}
        <View style={styles.row}>
          <Text style={styles.label}>Original prescription</Text>
          <Text style={styles.valuePlain}>
            Written by {original.prescriberName} on {original.dateWritten}; original quantity {original.originalQuantity} with {original.refills} refill(s) (total {originalTotal}).
          </Text>
        </View>

        <Text style={styles.section}>RATIONALE AND MONITORING</Text>
        <View style={styles.row}>
          <Text style={styles.label}>
            {decision.serviceType === "adaptation" ? "Rationale" : "Continuity rationale"}
          </Text>
          <Text style={styles.valuePlain}>
            {decision.serviceType === "adaptation" ? decision.changeRationale : decision.continuityRationale}
          </Text>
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

        <Text style={styles.section}>PRESCRIBER OF RECORD</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Pharmacist</Text>
          <Text style={styles.value}>{data.pharmacistName}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>OCP Registration No.</Text>
          <Text style={styles.valuePlain}>{data.pharmacistLicense}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Pharmacy</Text>
          <Text style={styles.valuePlain}>
            {pharmacy.name}
            {pharmacy.address ? ` — ${pharmacy.address}` : ""}
            {pharmacy.phone ? ` — ${pharmacy.phone}` : ""}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Notify</Text>
          <Text style={styles.valuePlain}>
            {notification.prescriberName} ({notification.prescriberContact}) notified via {notification.method}.
          </Text>
        </View>

        <View style={styles.signatureLine}>
          <Text>Pharmacist signature — {data.pharmacistName}</Text>
        </View>

        <Text style={styles.disclaimer}>
          CONFIDENTIAL — Privileged health information under PHIPA. This prescription was issued by a pharmacist under
          O. Reg. 256/24 (adaptation or renewal for continuity of care). Allergy, drug-interaction, and
          pregnancy/lactation screening are performed in the pharmacy management system and are not duplicated by this
          document. The patient was advised they may take this prescription to any pharmacy of their choice for
          dispensing.
        </Text>
      </Page>
    </Document>
  )
}
