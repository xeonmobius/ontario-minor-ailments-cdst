/**
 * Whether MedsCheck Annual can be offered to pharmacists.
 *
 * False until every shipped ministry template can be filled by the app and
 * the filled forms have been checked in Adobe Reader. Three of the four
 * ministry forms are encrypted, which `pdf-lib` cannot open, so only the
 * Personal Medication Record fills today. The `/medscheck` route still
 * exists; only the dashboard tile is hidden.
 *
 * Set to true once the templates are sorted out (see `notes.md`) and the
 * Reader check in the plan's Task 5 has been done.
 */
export const MEDSCHECK_READY = false
