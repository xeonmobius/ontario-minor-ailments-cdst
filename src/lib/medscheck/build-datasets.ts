import type {
  MedsCheckAddress,
  MedsCheckData,
  MedsCheckFlag,
  MedsCheckFollowUpProvider,
  MedsCheckIssue,
  MedsCheckMedication,
} from "@/types"
import { toDataXml, type DataNode } from "./data-xml"
import { MEDSCHECK_CHARACTERISTICS, MEDSCHECK_CHECKLIST, MEDSCHECK_SOURCES, type MedsCheckOption } from "./field-maps"
import type { MedsCheckFormId } from "./fill"

export const MEDSCHECK_SERVICE_TYPE = "MedsCheck Annual"
const INTERVIEW_LOCATION = "Pharmacy"
const TICKED = 1

/**
 * One builder per ministry form. Each returns the `form1` element of that
 * form's data section, using the element names from the ministry template.
 * Empty values are omitted by `toDataXml`, so an unanswered field simply
 * stays blank on the form.
 */
/** The `form1` element of a form's data section, before serialising. */
export function buildDatasetsNode(form: MedsCheckFormId, data: MedsCheckData): DataNode {
  if (form === "4975-47e") return buildAcknowledgementNode(data)
  if (form === "4967-47e") return buildWorksheetNode(data)
  if (form === "4968-47e") return buildRecordNode(data)
  return buildNotificationNode(data)
}

export function buildDatasets(form: MedsCheckFormId, data: MedsCheckData): string {
  return toDataXml({ form1: buildDatasetsNode(form, data) })
}

const findFlag = (flags: MedsCheckFlag[], key: string): MedsCheckFlag | undefined => flags.find((f) => f.key === key)

/** A yes/no pair where "yes" and "no" are separate boxes. */
function yesNo(answer: MedsCheckFlag["answer"]): DataNode | undefined {
  if (answer === "yes") return { yes: TICKED }
  if (answer === "no") return { no: TICKED }
  return undefined
}

/** A single checkbox group with an optional read-only "specify" box beside it. */
function optionGroup(option: MedsCheckOption, flag: MedsCheckFlag | undefined): DataNode | undefined {
  if (flag?.answer !== "yes") return undefined
  return { [option.field]: TICKED, specify: flag.detail }
}

function addressNode(address: MedsCheckAddress, keys: { unit: string; streetNo: string; streetName: string; poBox: string; city: string; province: string; postal: string }): DataNode {
  return {
    [keys.unit]: address.unitNo,
    [keys.streetNo]: address.streetNo,
    [keys.streetName]: address.streetName,
    [keys.poBox]: address.poBox,
    [keys.city]: address.city,
    [keys.province]: address.province,
    [keys.postal]: address.postalCode,
  }
}

const LOWER = { unit: "unitNo", streetNo: "streetNo", streetName: "streetName", poBox: "poBox", city: "city", province: "province", postal: "postalCode" }
const UPPER = { unit: "UnitNo", streetNo: "StreetNo", streetName: "StreetName", poBox: "PoBox", city: "City", province: "Province", postal: "PostalCode" }

function patientName(data: MedsCheckData): string {
  return [data.patient.firstName, data.patient.lastName].filter(Boolean).join(" ")
}

/**
 * The Record's "not taking any non-prescription products" box, read off the
 * list itself. Ticked only when every row is typed and every type is a
 * prescription — an untyped row leaves the box for the pharmacist.
 */
function onlyPrescriptionMeds(medications: MedsCheckMedication[]): boolean {
  return medications.length > 0 && medications.every((med) => med.type === "rx")
}

function oneLineAddress(address: MedsCheckAddress): string {
  return [address.unitNo && `Unit ${address.unitNo}`, address.streetNo, address.streetName, address.poBox && `PO Box ${address.poBox}`, address.city, address.province, address.postalCode]
    .filter(Boolean)
    .join(" ")
}

// --- 4968-47E: MedsCheck Personal Medication Record ------------------------

function recordCells(med: MedsCheckMedication): DataNode {
  return {
    Cell1: [med.name, med.strength, med.dosageForm].filter(Boolean).join(" "),
    Cell2: med.indication,
    Cell3: med.directions,
    Cell4: med.recordComments,
  }
}

export function buildRecordNode(data: MedsCheckData): DataNode {
  const [first, second, third, ...rest] = data.medications
  return {
    medsCheckName: data.pharmacistName,
    medsChecktelephoneNo: data.pharmacy.phone,
    medsCheckFaxNumber: data.pharmacy.fax,
    medsCheckDate: data.reviewDate,
    page1: {
      medsCheck: MEDSCHECK_SERVICE_TYPE,
      location: INTERVIEW_LOCATION,
      patientInformation: {
        lastName: data.patient.lastName,
        firstName: data.patient.firstName,
        dateOfBirth: data.patient.dateOfBirth,
        address: addressNode(data.patient.address, UPPER),
        telephoneNo: data.patient.phone,
        dateOfInterview: data.reviewDate,
        email: data.patient.email,
        sourcesCaregiverOrContactName: {
          lastName: data.caregiver.lastName,
          firstName: data.caregiver.firstName,
          telephoneNo: data.caregiver.phone,
        },
      },
      primaryCareProvider: {
        lastName: data.provider.lastName,
        firstName: data.provider.firstName,
        telephoneNo: data.provider.phone,
        faxNumber: data.provider.faxNumber,
      },
      knownAllergiesAndIntolerances: {
        allergies: data.noKnownAllergies ? "No known allergies or intolerances" : data.allergies,
        patientNotTakingNonPrescriptionProducts: onlyPrescriptionMeds(data.medications) ? TICKED : undefined,
      },
      // The form has three fixed rows and repeats `Row8` for the rest.
      Table1: {
        Row1: first ? recordCells(first) : undefined,
        Row2: second ? recordCells(second) : undefined,
        Row3: third ? recordCells(third) : undefined,
        Row8: rest.map(recordCells),
      },
    },
  }
}

// --- 4975-47E: Patient Acknowledgement --------------------------------------

export function buildAcknowledgementNode(data: MedsCheckData): DataNode {
  return {
    page1: {
      patientInformation: {
        lastName: data.patient.lastName,
        firstName: data.patient.firstName,
        address: { ...addressNode(data.patient.address, LOWER), telephoneNo: data.patient.phone, email: data.patient.email },
      },
      pharmacyInformation: {
        pharmacyName: data.pharmacy.name,
        address: { ...addressNode(data.pharmacy.address, LOWER), telephoneNo: data.pharmacy.phone, faxNumber: data.pharmacy.fax },
      },
      services: { service: { medsCheckAnnual: TICKED } },
      signature: { Date: data.acknowledgementDate, patientsSignature: data.patientSignature ?? undefined },
    },
  }
}

// --- 4976-47E: Healthcare Provider Notification -----------------------------

function issueText(issues: MedsCheckIssue[]): string {
  return issues
    .map((issue) =>
      [
        `${issue.issueType}: ${issue.conditionNotAddressed}`,
        issue.suggestedTherapy && `Suggested therapy: ${issue.suggestedTherapy}`,
        issue.actionTaken && `Action taken: ${issue.actionTaken}`,
      ]
        .filter(Boolean)
        .join(". "),
    )
    .join("\n")
}

export function buildNotificationNode(data: MedsCheckData): DataNode {
  const hasIssues = data.issues.length > 0 && !data.noTherapeuticIssues
  return {
    page1: {
      address: {
        to: patientName(data) ? `${data.provider.firstName} ${data.provider.lastName}`.trim() : "",
        faxNumber: data.provider.faxNumber,
        telephoneNo: data.provider.phone,
        email: data.provider.email,
        dateOfMedsCheckReview: data.reviewDate,
        patientsName: patientName(data),
        patientsAddress: oneLineAddress(data.patient.address),
        patientTelephoneNo: data.patient.phone,
      },
      dateOfMedsCheckReview: data.reviewDate,
      // The two statements are a radio-style choice: 1 = no issues, 2 = issues attached.
      medsCheckPro: { inspectiongrp: hasIssues ? "2" : "1" },
      issues: { issues: hasIssues ? issueText(data.issues) : undefined, pharmacistFullName: data.pharmacistName },
    },
  }
}

// --- 4967-47E: Pharmacists Worksheet ----------------------------------------

const MED_TYPE_LABEL = { rx: "Rx", otc: "OTC", nhp: "NHP" } as const

function medicationRow(med: MedsCheckMedication): DataNode {
  return {
    nameOfProduct: med.name,
    strengthOfProduct: med.strength,
    dosageForm: med.dosageForm,
    directionsForUse: med.directions,
    indication: med.indication,
    adherenceIssue: yesNo(med.adherenceIssue),
    rX: med.type ? MED_TYPE_LABEL[med.type] : undefined,
    patientsComments: med.patientComments,
    pharmacistNotes: med.pharmacistNotes,
    commentsForMedsCheck: med.recordComments,
  }
}

function lifestyleNode(data: MedsCheckData): DataNode {
  const { lifestyle } = data
  const section = (box: string, flag: MedsCheckFlag, detail: string, paired: boolean): DataNode => ({
    [box]: flag.answer ? TICKED : undefined,
    ...(paired ? { inspectiongrp: yesNo(flag.answer) } : {}),
    [detail]: flag.answer === "yes" ? flag.detail : undefined,
  })
  return {
    tobacco: section("tobacco", lifestyle.tobacco, "cigarettesPerDay", true),
    cessation: { smoking: lifestyle.smokingCessation ? TICKED : undefined },
    recreational: section("recreationalDrugUse", lifestyle.recreationalDrugs, "frequency", true),
    alcohol: section("alcoholUse", lifestyle.alcohol, "frequency", true),
    exerciseRegimen: section("exercise", lifestyle.exercise, "regimen", false),
    other: section("other", lifestyle.other, "specify", false),
  }
}

function groups(options: readonly MedsCheckOption[], flags: MedsCheckFlag[]): DataNode {
  const node: DataNode = {}
  for (const option of options) {
    const group = optionGroup(option, findFlag(flags, option.key))
    if (group) node[option.container] = group
  }
  return node
}

function followUpNode(providers: MedsCheckFollowUpProvider[]): DataNode | undefined {
  if (providers.length === 0) return undefined
  return {
    healthCareProvidersToCommunicate: TICKED,
    healthCareProvider1: providers.map((p) => ({ lastName: p.lastName, firstName: p.firstName, specialty: p.specialty })),
  }
}

/** "First Last" → "Last, First", as the Worksheet's pharmacist box asks. */
export function lastCommaFirst(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length < 2) return fullName.trim()
  return `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(" ")}`
}

export function buildWorksheetNode(data: MedsCheckData): DataNode {
  const pharmacyAddress = addressNode(data.pharmacy.address, LOWER)
  return {
    page1: {
      patientInformation: {
        medsCheck: MEDSCHECK_SERVICE_TYPE,
        lastName: data.patient.lastName,
        firstName: data.patient.firstName,
        gender: data.patient.gender,
        dateOfBirth: data.patient.dateOfBirth,
        healthCardNumber: data.patient.healthCardNumber,
        telephoneNo: data.patient.phone,
        patientAddress: addressNode(data.patient.address, UPPER),
        email: data.patient.email,
        datePatientSignedAcknowledgementForm: data.acknowledgementDate,
      },
      caregiverPatientsAgentInfo: {
        lastName: data.caregiver.lastName,
        firstName: data.caregiver.firstName,
        telephoneNo: data.caregiver.phone,
        email: data.caregiver.email,
        notes: data.caregiver.notes,
      },
      primaryCareProvider: {
        lastName: data.provider.lastName,
        firstName: data.provider.firstName,
        designation: data.provider.designation,
        telephoneNo: data.provider.phone,
        faxNumber: data.provider.faxNumber,
        email: data.provider.email,
      },
      knownAllergiesAndIntolerances: {
        allergies: data.allergies,
        noContactWithSpecificPractitioner: data.noKnownAllergies ? TICKED : undefined,
      },
      interview: { pharmacy: { pharmacy: TICKED, pharmacyName: data.pharmacy.name, ...pharmacyAddress } },
      lifeStyleInformation: lifestyleNode(data),
      comorbidities: { comorbidities: data.comorbidities },
      clinicalNeedForService: {
        sourceOfService: { comorbidities: data.clinicalNeed },
        patientCharacteristics: groups(MEDSCHECK_CHARACTERISTICS, data.characteristics),
      },
    },
    page2: {
      sourcesConsulted: groups(MEDSCHECK_SOURCES, data.sources),
      currentMedication: { medication: data.medications.map(medicationRow) },
      clinicallyRelevantMedications: {
        medication: data.discontinued.map((med) => ({
          nameOfProduct: [med.name, med.strength, med.dosageForm, med.previousDirections].filter(Boolean).join(", "),
          notes: med.notes,
        })),
      },
      therapeuticIssuesNotAddressed: {
        therapeuticIssue: data.noTherapeuticIssues
          ? undefined
          : data.issues.map((issue) => ({
              symptomOrConditionNotAddressed: issue.issueType,
              specify: issue.conditionNotAddressed,
              suggestedTherapy: issue.suggestedTherapy,
              actionTaken: issue.actionTaken,
            })),
      },
    },
    page3: {
      checklistOfCompleteness: groups(MEDSCHECK_CHECKLIST, data.checklist),
      planForFollowUp: { communicate: followUpNode(data.followUpProviders) },
      summaryAndGoals: {
        summaryOfTodaysDiscussion: data.summary,
        patientGoals: data.patientGoals,
        whatIWillDo: data.whatIWillDo,
        listOfResources: data.resources,
        otherFollowUp: data.otherFollowUp,
      },
      preparedBy: {
        pharmacistFullName: lastCommaFirst(data.pharmacistName),
        ocpNumber: data.pharmacistLicense,
        dateOfMedsCheckReview: data.reviewDate,
        appointmentTimeOfMedsCheckReview: data.reviewTime,
      },
    },
  }
}

/** Dotted path of every element `toDataXml` would emit for `node`, containers included. */
export function flattenDataPaths(node: DataNode, prefix = ""): string[] {
  const paths = new Set<string>()
  for (const [name, value] of Object.entries(node)) {
    if (value === null || value === undefined || value === "") continue
    const path = prefix ? `${prefix}.${name}` : name
    paths.add(path)
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item && typeof item === "object") {
        for (const inner of flattenDataPaths(item as DataNode, path)) paths.add(inner)
      }
    }
  }
  return [...paths]
}
