"use client"

import { Document, Page } from "@react-pdf/renderer"
import type {
  AdministrationRoute,
  AdministrationSite,
  CaptureMethod,
  PatientInfo,
  PharmacyDefaults,
  SignerRelationship,
  VaccinationAdministration,
  VaccinationOutcome,
  WithholdReason,
} from "@/types"
import type { VaccineProduct } from "@/lib/vaccines/catalog"
import { getWithholdReasonOption } from "@/lib/vaccines/withhold-reasons"
import {
  CheckList,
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

const ROUTE_LABEL: Record<AdministrationRoute, string> = {
  IM: "Intramuscular (IM)",
  SC: "Subcutaneous (SC)",
  ID: "Intradermal (ID)",
  intranasal: "Intranasal",
  oral: "Oral",
}

const SITE_LABEL: Record<AdministrationSite, string> = {
  left_deltoid: "Left deltoid",
  right_deltoid: "Right deltoid",
  left_vastus_lateralis: "Left vastus lateralis",
  right_vastus_lateralis: "Right vastus lateralis",
  left_arm: "Left arm",
  right_arm: "Right arm",
  nasal: "Nasal",
  oral: "Oral",
  other: "Other",
}

interface VaccinationRecordPdfProps {
  vaccine: VaccineProduct
  patient: PatientInfo
  outcome: VaccinationOutcome
  administration: VaccinationAdministration | null
  withholdReason?: WithholdReason
  withholdNote?: string
  contraindicationsChecked: string[]
  consentSignatureDataUrl?: string | null
  consentSignerName?: string
  consentSignerRelationship?: SignerRelationship
  consentCaptureMethod?: CaptureMethod
  consentStatementVersion?: string
  consentCapturedAt?: string
  dateOfAssessment: string
  pharmacy: PharmacyDefaults | null
  protocolVersion?: string
}

export function VaccinationRecordPdf({
  vaccine,
  patient,
  outcome,
  administration,
  withholdReason,
  withholdNote,
  contraindicationsChecked,
  consentSignatureDataUrl,
  consentSignerName,
  consentSignerRelationship,
  consentCaptureMethod,
  consentStatementVersion,
  consentCapturedAt,
  dateOfAssessment,
  pharmacy,
  protocolVersion,
}: VaccinationRecordPdfProps) {
  const administered = outcome === "administered"
  const withholdOption = getWithholdReasonOption(withholdReason ?? null)
  const nextDue =
    administered && administration
      ? administration.doseNumber < administration.seriesTotal
        ? `Dose ${administration.doseNumber + 1} of ${administration.seriesTotal} — contact patient to schedule.`
        : "Series complete."
      : null

  const meta = [
    dateOfAssessment,
    protocolVersion ? `Protocol: ${protocolVersion.slice(0, 8)}` : "",
  ].filter(Boolean)

  const patientAddress = [patient.address, patient.city, patient.postalCode]
    .filter(Boolean)
    .join(", ")

  const consentLine = consentCaptureMethod
    ? `Patient/SDM consent captured ${consentCaptureMethod === "verbal_attested" ? "verbally" : "in-person"}${consentCapturedAt ? ` on ${consentCapturedAt.slice(0, 10)}` : ""}${consentStatementVersion ? ` — statement version ${consentStatementVersion}` : ""}.${consentSignerName ? ` Signer: ${consentSignerName}` : ""}${consentSignerRelationship ? ` (${consentSignerRelationship})` : ""}.`
    : null

  return (
    <Document>
      <Page size="LETTER" style={pdfStyles.page}>
        <PdfHeader
          title={
            administered
              ? "VACCINATION ADMINISTRATION RECORD"
              : "VACCINATION NOT ADMINISTERED — RECORD"
          }
          subtitle={`${vaccine.name} — Pharmacist Injecting Agent`}
          meta={meta}
        />

        <PdfBanner>{vaccine.name}</PdfBanner>

        {pharmacy ? (
          <PharmacyBlock
            name={pharmacy.pharmacyName}
            addressLine={`${pharmacy.address}${pharmacy.city ? `, ${pharmacy.city}` : ""}, ${pharmacy.province} ${pharmacy.postalCode}`}
            phone={pharmacy.phone}
            fax={pharmacy.fax}
            pharmacistName={pharmacy.pharmacistName}
            licenseLabel="License"
            license={pharmacy.provincialLicense}
          />
        ) : null}

        <Columns>
          <Col>
            <SectionLabel>Patient</SectionLabel>
            <Field label="Name" value={patient.name} />
            <Field label="DOB" value={patient.dob} />
            <Field label="Sex" value={patient.sex} />
            <Field label="Phone" value={patient.phone} />
            <Field label="Address" value={patientAddress} />
          </Col>
          <Col>
            <SectionLabel>Encounter</SectionLabel>
            <Field label="Date" value={dateOfAssessment} />
            <Field label="Encounter" value={patient.encounterType || "—"} />
            <Field label="Pharmacist" value={pharmacy?.pharmacistName || "—"} />
            <Field
              label="Outcome"
              value={administered ? "Administered" : "Not administered"}
            />
            {!administered ? (
              <Field
                label="Reason"
                value={withholdOption?.label ?? withholdReason ?? "—"}
              />
            ) : null}
          </Col>
        </Columns>

        {administered && administration ? (
          <>
            <SectionLabel>Administration</SectionLabel>
            <PdfTable
              headers={[
                "Vaccine",
                "Dose",
                "Lot",
                "Expiry",
                "Manufacturer",
                "Route",
                "Site",
                "Volume",
              ]}
              rows={[
                [
                  administration.vaccineName,
                  `${administration.doseNumber} of ${administration.seriesTotal}`,
                  administration.lotNumber,
                  administration.expiryDate,
                  administration.manufacturer || "—",
                  ROUTE_LABEL[administration.route],
                  SITE_LABEL[administration.site],
                  administration.doseVolume,
                ],
              ]}
              flex={[1.6, 0.6, 0.8, 0.8, 1, 1.2, 1.1, 0.6]}
            />
          </>
        ) : null}

        <Columns>
          <Col>
            <SectionLabel>Contraindications Screened</SectionLabel>
            {contraindicationsChecked.length > 0 ? (
              <CheckList items={contraindicationsChecked} tone="amber" />
            ) : (
              <CheckList
                items={[
                  "None identified. Confirmed against the patient's record in the pharmacy management system.",
                ]}
                tone="green"
              />
            )}
          </Col>
          {administered && vaccine.patientEducation.length > 0 ? (
            <Col>
              <SectionLabel>Patient Education Provided</SectionLabel>
              <CheckList items={vaccine.patientEducation} tone="green" />
            </Col>
          ) : null}
        </Columns>

        {nextDue && administration?.administrationNotes ? (
          <Columns>
            <Col>
              <NoteBlock title="Follow-up">{nextDue}</NoteBlock>
            </Col>
            <Col>
              <NoteBlock title="Administration Notes">
                {administration.administrationNotes}
              </NoteBlock>
            </Col>
          </Columns>
        ) : (
          <>
            {nextDue ? <NoteBlock title="Follow-up">{nextDue}</NoteBlock> : null}
            {administration?.administrationNotes ? (
              <NoteBlock title="Administration Notes">
                {administration.administrationNotes}
              </NoteBlock>
            ) : null}
          </>
        )}

        {withholdNote ? <NoteBlock title="Notes">{withholdNote}</NoteBlock> : null}

        <SignatureRow
          left={{
            title: "Pharmacist Signature",
            label: `${pharmacy?.pharmacistName || "__________"} — License #${pharmacy?.provincialLicense || "__________"}`,
          }}
          right={{
            title: `Patient / SDM Signature${consentSignerRelationship && consentSignerRelationship !== "self" ? ` (${consentSignerRelationship})` : ""}`,
            label: consentSignerName || "__________",
            imageUrl: consentSignatureDataUrl,
          }}
        />

        <PhipaFooter
          text="CONFIDENTIAL — Privileged health information under PHIPA. Vaccine administered by a pharmacist under the Ontario pharmacist injecting-agent authority. Report this administration to COVaxON / your local public health unit. Allergy, drug-interaction, and pregnancy/lactation screening are performed in the pharmacy management system and are not duplicated by this record."
          consentLine={consentLine}
          footer="Vaccination Administration Record — Ontario pharmacist injecting-agent authority"
        />
      </Page>
    </Document>
  )
}
