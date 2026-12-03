import { Document, Page } from "@react-pdf/renderer"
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

/**
 * The new prescription document for an adapted or renewed prescription.
 * The pharmacist becomes the prescriber, so the document carries every
 * element OCP requires on a prescription (patient, drug, directions, the
 * issuing pharmacist's College number) and is signed by pen.
 */
export function AdaptationPrescriptionPdf({ data }: { data: AdaptationData }) {
  const { original, patient, decision, notification, pharmacy } = data
  const isAdapt = decision.serviceType === "adaptation"
  const heading = isAdapt ? "Adapted Prescription" : "Renewed Prescription"
  const subtitle = isAdapt
    ? "Pharmacist adaptation under O. Reg. 256/24"
    : "Pharmacist renewal for continuity of care under O. Reg. 256/24"

  const bannerText = [original.drugName, original.strength].filter(Boolean).join(" ")
  const patientAddress = [patient.address, patient.city, patient.province, patient.postalCode]
    .filter(Boolean)
    .join(", ")
  const strengthForm = [original.strength, original.dosageForm].filter(Boolean).join(" — ") || "—"
  const changes = decision.changes.filter(
    (c) => c.to.trim() !== "" && c.to.trim() !== c.from.trim(),
  )
  const rationale = isAdapt ? decision.changeRationale : decision.continuityRationale
  const guidelinesLabs = [
    decision.guidelinesConsulted ? `Guidelines: ${decision.guidelinesConsulted}` : "",
    decision.labsConsidered ? `Labs: ${decision.labsConsidered}` : "",
  ]
    .filter(Boolean)
    .join(" | ")

  const deliveryMethod =
    notification.method === "fax"
      ? "fax"
      : notification.method === "hand"
        ? "patient delivery"
        : "other"

  return (
    <Document>
      <Page size="LETTER" style={pdfStyles.page}>
        <PdfHeader title={heading} subtitle={subtitle} meta={[`Issued ${data.dateIssued}`]} />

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
          <Col>
            <SectionLabel>Patient</SectionLabel>
            <Field label="Name" value={patient.name} />
            <Field label="Address" value={patientAddress} />
          </Col>
          <Col>
            <SectionLabel>Original Prescription</SectionLabel>
            <Field label="Prescriber" value={original.prescriberName} labelWidth={60} />
            <Field label="Contact" value={original.prescriberContact} labelWidth={60} />
            <Field label="Written" value={original.dateWritten} labelWidth={60} />
            {original.isControlledSubstance ? (
              <Field label="Received" value={original.dateReceived} labelWidth={60} />
            ) : null}
            {original.originalQuantity > 0 ? (
              <Field
                label="Original qty"
                value={`${original.originalQuantity} + ${original.refills} refill(s)`}
                labelWidth={60}
              />
            ) : null}
          </Col>
        </Columns>

        <SectionLabel>Prescription</SectionLabel>
        {isAdapt ? (
          <>
            <PdfTable
              headers={["Drug", "Strength / Form", "New Directions (Sig)"]}
              rows={[[original.drugName, strengthForm, decision.newDirections]]}
              flex={[1.4, 1.1, 3]}
            />
            {changes.length > 0 ? (
              <>
                <SectionLabel>Changes Made</SectionLabel>
                <PdfTable
                  headers={["Element", "Original", "New"]}
                  rows={changes.map((c) => [ELEMENT_LABELS[c.element], c.from || "—", c.to])}
                  flex={[1, 2, 2]}
                />
              </>
            ) : null}
          </>
        ) : (
          <PdfTable
            headers={["Drug", "Strength / Form", "Directions (Sig)", "Qty", "Days Supply", "Refills"]}
            rows={[
              [
                original.drugName,
                strengthForm,
                [original.dose, original.frequency].filter(Boolean).join(" ") ||
                  "As per original prescription",
                String(decision.quantity ?? ""),
                `${decision.daysSupply} days`,
                String(decision.refills ?? 0),
              ],
            ]}
            flex={[1.4, 1.1, 2, 0.6, 0.8, 0.6]}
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

        <Field
          label="Notified"
          labelWidth={60}
          value={`${notification.prescriberName} (${notification.prescriberContact}) via ${deliveryMethod}`}
        />

        <SignatureRow
          left={{
            title: "Pharmacist Signature",
            label: `${data.pharmacistName} — OCP Reg #${data.pharmacistLicense}`,
          }}
          right={{
            title: "Date Signed",
            label: data.dateIssued,
          }}
        />

        <PhipaFooter
          text="CONFIDENTIAL — Privileged health information under PHIPA. This prescription was issued by a pharmacist under O. Reg. 256/24 (adaptation or renewal for continuity of care). Allergy, drug-interaction, and pregnancy/lactation screening are performed in the pharmacy management system and are not duplicated by this document. The patient was advised they may take this prescription to any pharmacy of their choice for dispensing."
          footer="Ontario Minor Ailments CDST"
        />
      </Page>
    </Document>
  )
}
