---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# Landing page — `/` (signed-out visitors)

## Scope and visitor mode
New public surface at `/` for signed-out visitors. Signed-in users keep the existing ailment dashboard at the same route. Mode: persuade.

## Audience, job, action
Ontario pharmacist-owner, reading on a phone or laptop, deciding in under a minute whether to try the beta. Action: create a pharmacy account at `/signup` (self-serve). Secondary: sign in.

## Proof and content (all that may be claimed)
19 minor ailments (live). MedsCheck, renewal and adaptation presented as beta. One entry, finished PDFs, printed and signed with a pen. No patient data stored. CAD $25/month flat, unlimited pharmacists. No testimonials, logos or usage figures. Sample documents are labelled synthetic and use a regimen from the UTI card.

## Constraints
WCAG 2.1 AA. Incumbent world (teal, warm neutral, Geist, 8px radius). Product name undecided: the wordmark reads "Ontario Minor Ailments CDST".

## Direction contract
THESIS: The finished documents are the product. The page opens on two filled sheets at near paper scale on a desk, refusing the category default of a headline beside a product screenshot.

OWN-WORLD: Teal `--primary` on warm neutral; white sheets with a teal rule under the heading, small caps labels, blue values; a counter-grey desk behind. Geist throughout, 8px radii, no shadows except the sheets'.

STORY: The pharmacist sees the prescription and the doctor's letter already written, understands that the assessment screens red flags and fills both, believes the regulation is encoded rather than remembered, and creates an account.

FIRST VIEWPORT: 60px nav (wordmark, three links, Sign in, account button). A headline strip, left-aligned, about 130px: "Two documents, finished before the patient leaves the counter." The rest is the desk: two sheets side by side at roughly 550px wide, a third tucked behind; a bottom bar holds the price and the primary action "Create your pharmacy account". On a phone: one sheet, the second peeking behind it, the bar still inside the first viewport.

Signature interaction: paper lift. On a wide screen, hovering a sheet lifts and straightens it; on a phone the two sheets are stacked and a two-button toggle swaps which is in front, with the account button placed under the headline instead of in the bar. One 300ms ease, disabled under reduced motion. Motion grammar: that single move only.

FORM: The Two Papers, dealt lead (list index 3) on re-roll round 1.
seed: 14c28017fbaa82582be98c25e7c54e5e

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
Public name. Whether the three beta services should stay behind the word "beta" after merge.
