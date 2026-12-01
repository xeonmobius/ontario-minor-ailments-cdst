/**
 * Whether MedsCheck Annual can be offered to pharmacists.
 *
 * False until every form can be generated and the filled forms have been
 * checked against the Ministry's own forms in Adobe Acrobat:
 * - the Pharmacist's Worksheet still needs its repeating rows built;
 * - nobody has yet compared the generated forms with the Ministry's.
 *
 * The `/medscheck` route still exists; only the dashboard tile is hidden.
 * Set to true once both are done (see `notes.md`).
 */
export const MEDSCHECK_READY = false
