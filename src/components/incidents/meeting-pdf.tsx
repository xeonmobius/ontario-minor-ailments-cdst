import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer"
import type { CqiMeeting, IncidentRecord } from "@/types/incidents"
import { INCIDENT_TYPE_OPTIONS, labelFor } from "@/lib/incidents/constants"

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#111827",
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: "#d1d5db",
    paddingBottom: 10,
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    color: "#4b5563",
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 6,
    color: "#1f2937",
  },
  row: {
    marginBottom: 4,
    lineHeight: 1.4,
  },
  disclaimer: {
    marginTop: 20,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    fontSize: 8,
    color: "#6b7280",
  },
})

export function CqiMeetingPdf({
  meeting,
  pharmacyName,
  reviewedIncidents,
}: {
  meeting: CqiMeeting
  pharmacyName: string
  reviewedIncidents: IncidentRecord[]
}) {
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Quarterly CQI Meeting Summary — {meeting.quarter}</Text>
          <Text style={styles.subtitle}>
            {pharmacyName || "Ontario Pharmacy"} · Meeting Date: {meeting.meetingDate}
            {meeting.agendaSections.noteTaker
              ? ` · Note Taker: ${meeting.agendaSections.noteTaker}`
              : ""}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Attendees</Text>
          {meeting.attendees.map((a, idx) => (
            <Text key={idx} style={styles.row}>
              • {a.name} ({a.role})
            </Text>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Previous Action Plans &amp; SSA Follow-Up</Text>
          <Text style={styles.row}>
            {meeting.agendaSections.previousFollowUpNotes || "No follow-up notes recorded."}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Successes &amp; Safety Tips</Text>
          <Text style={styles.row}>
            {meeting.agendaSections.successesAndSafetyTips || "None recorded."}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Reviewed Events ({reviewedIncidents.length})
          </Text>
          {reviewedIncidents.length === 0 ? (
            <Text style={styles.row}>No specific events linked.</Text>
          ) : (
            reviewedIncidents.map((inc) => (
              <Text key={inc.id} style={styles.row}>
                • {inc.incidentDate} —{" "}
                {inc.eventKind === "incident" ? "Medication Incident" : "Near Miss"} (
                {labelFor(INCIDENT_TYPE_OPTIONS, inc.incidentType)})
              </Text>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Discussion Notes</Text>
          <Text style={styles.row}>{meeting.notes || "No notes recorded."}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Action Items</Text>
          {meeting.actionItems.length === 0 ? (
            <Text style={styles.row}>No action items recorded.</Text>
          ) : (
            meeting.actionItems.map((item, idx) => (
              <Text key={idx} style={styles.row}>
                {idx + 1}. {item.description}
                {item.ownerName ? ` — Owner: ${item.ownerName}` : ""}
                {item.dueDate ? ` (Due: ${item.dueDate})` : ""}
              </Text>
            ))
          )}
        </View>

        <Text style={styles.disclaimer}>
          OCP AIMS Continuous Quality Improvement Record · Minutes shared with pharmacy team:{" "}
          {meeting.agendaSections.sharedWithTeam ? "Yes" : "Pending"} · Contains no direct patient
          identifiers. Allergy, drug interaction, and dispensing records remain in the pharmacy
          management system (PMS).
        </Text>
      </Page>
    </Document>
  )
}
