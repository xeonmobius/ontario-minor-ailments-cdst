import { Document, Page, Text } from "@react-pdf/renderer"
import type { AdaptationChangeElement, AdaptationData } from "@/types"
import {
  Col,
  Columns,
  Field,
  NoteBlock,
  PdfBanner,
  PdfHeader,
  PdfTable,
  PharmacyBlock,
  PhipaFooter,
  SectionLabel,
  SignatureRow,
  pdfStyles,
} from "@/components/pdf/pdf-kit"

const ELEMENT_LABELS: Record<AdaptationChangeElement, string> = {
  dose: "Dose",
  dosageForm: "Dosage form",
  regimen: "Regimen",
  route: "Route",
}

function CopyRecipient({
  label,
  name,
  contact,
}: {
  label: string
  name: string
  contact: string
}) {
  return (
    <Col>
      <SectionLabel>{label}</SectionLabel>
      <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", marginBottom: 1 }}>
        {name || "________________________"}
      </Text>
      <Text style={{ fontSize: 7.5 }}>
        {contact || "________________________"}
      </Text>
    </Col>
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
  const { original, patient, decision, notification, pharmacy } = data
  const isAdapt = decision.serviceType === "adaptation"
  const changes = decision.changes.filter(
    (c) => c.to.trim() !== "" && c.to.trim() !== c.from.trim(),
  )
  const rationale = isAdapt ? decision.changeRationale : decision.continuityRationale
  const bannerText = [original.drugName, original.strength].filter(Boolean).join(" ")
  const patientAddress = [patient.address, patient.city, patient.province, patient.postalCode]
    .filter(Boolean)
    .join(", ")
  const guidelinesLabs = [
    decision.guidelinesConsulted ? `Guidelines: ${decision.guidelinesConsulted}` : "",
    decision.labsConsidered ? `Labs: ${decision.labsConsidered}` : "",
  ]
    .filter(Boolean)
    .join(" | ")

  const deliveryVerb =
    notification.method === "fax"
      ? "Faxed"
      : notification.method === "hand"
        ? "Given to the patient for delivery"
        : "Delivered"

  return (
    <Document>
      <Page size="LETTER" style={pdfStyles.page}>
        <PdfHeader
          title={`Notification of ${isAdapt ? "Adapted" : "Renewed"} Prescription`}
          subtitle="For your records and continuity of care — no response is required."
          meta={[`Date: ${data.dateIssued}`]}
        />

        <PdfBanner>{bannerText}</PdfBanner>

        <PharmacyBlock
          name={pharmacy.name}
          addressLine={pharmacy.address}
          phone={pharmacy.phone}
          fax={pharmacy.fax}
          pharmacistName={data.pharmacistName}
          licenseLabel="OCP Reg#"
          license={data.pharmacistLicense}
        />

        <Columns>
          <CopyRecipient
            label="Copy — Prescriber"
            name={notification.prescriberName}
            contact={notification.prescriberContact}
          />
          <CopyRecipient
            label="Copy — Primary Care Provider"
            name={notification.pcpName}
            contact={notification.pcpContact}
          />
        </Columns>

        <Columns>
          <Col>
            <SectionLabel>Patient</SectionLabel>
            <Field label="Name" value={patient.name} />
            <Field label="Address" value={patientAddress} />
          </Col>
          <Col>
            <SectionLabel>Original Prescription</SectionLabel>
            <Field
              label="Drug"
              value={[original.drugName, original.strength, original.dosageForm]
                .filter(Boolean)
                .join(" — ")}
            />
            <Field label="Prescriber" value={original.prescriberName} />
            <Field label="Written" value={original.dateWritten} />
          </Col>
        </Columns>

        <SectionLabel>What Was Done</SectionLabel>
        {isAdapt ? (
          <>
            <PdfTable
              headers={["Element", "Original", "New"]}
              rows={changes.map((c) => [ELEMENT_LABELS[c.element], c.from || "—", c.to])}
              flex={[1, 2, 2]}
            />
            <Field label="New directions" value={decision.newDirections} labelWidth={70} />
          </>
        ) : (
          <PdfTable
            headers={["Action", "Quantity", "Days Supply", "Refills"]}
            rows={[
              [
                "Renewed",
                String(decision.quantity ?? ""),
                `${decision.daysSupply} days`,
                String(decision.refills ?? 0),
              ],
            ]}
            flex={[1, 1, 1, 1]}
          />
        )}

        <Columns>
          <Col>
            <NoteBlock title="Rationale">{rationale}</NoteBlock>
          </Col>
          <Col>
            {decision.monitoringPlan ? (
              <NoteBlock title="Follow-up & Monitoring">{decision.monitoringPlan}</NoteBlock>
            ) : null}
          </Col>
        </Columns>

        {guidelinesLabs ? (
          <NoteBlock title="Guidelines & Labs">{guidelinesLabs}</NoteBlock>
        ) : null}

        <NoteBlock title="Delivery">
          {deliveryVerb} to the prescriber on {data.dateIssued}. This notification is provided for
          your records and continuity of care; no response is required.
        </NoteBlock>

        <SignatureRow
          left={{
            title: "Pharmacist Signature",
            label: `${data.pharmacistName} — OCP Reg #${data.pharmacistLicense}`,
          }}
          right={{
            title: "Date",
            label: data.dateIssued,
          }}
        />

        <PhipaFooter
          text="CONFIDENTIAL — Privileged health information under PHIPA. This prescription was adapted or renewed by a pharmacist under O. Reg. 256/24. Allergy, drug-interaction, and pregnancy/lactation screening are performed in the pharmacy management system and are not duplicated by this notification."
          footer="Ontario Minor Ailments CDST"
        />
      </Page>
    </Document>
  )
}
