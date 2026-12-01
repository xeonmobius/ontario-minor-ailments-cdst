# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: a pharmacist who owns or practices at one independent or small-chain Ontario pharmacy. They are at the counter, time-pressured, during a live patient consultation. They read a landing page on a phone or a laptop and decide in under a minute whether the tool is worth trying.

## Product Purpose

A clinical decision support tool (CDST) that guides Ontario community pharmacists through assessing and prescribing for 19 minor ailments under O. Reg. 256/24: patient intake, red-flag screening, treatment selection, and PDF generation (prescription and doctor notification). Success: the pharmacist confidently prescribes the right treatment in under five minutes per patient, with complete documentation.

## Positioning

Built for Ontario pharmacists' own expanded scope, with the province's regulation and college rules encoded directly in the flow: red flags block prescribing rather than warn, and the forms the Ministry and College require are produced for the pharmacist instead of written by hand.

## Operating Context

- Used live at the counter, standing, often on a tablet, with a patient present.
- Runs beside the pharmacy management system (PMS). The PMS owns allergies, current medications and billing; the CDST never duplicates those checks.
- Documents are printed and signed with a pen. Some Ministry forms open only in Adobe Reader or Acrobat.
- Ontario English only today.

## Capabilities and Constraints

- Live on `main`: the 19-ailment assessment wizard producing the prescription and doctor-notification PDFs; pharmacist accounts per pharmacy; per-pharmacy pay-to-use billing through Polar.
- Built and on feature branches, presented on the landing page as beta (not yet merged): MedsCheck Annual, prescription renewal, and prescription adaptation.
- PHIPA-regulated health app. Patient data is processed in the browser and is not stored on a server today.
- Red flags block prescribing: fail safe, not fail loud. This must never be weakened.
- Per-pharmacy billing is CAD $25 per month, flat, unlimited pharmacists. Billing currently runs in Polar's sandbox; going live is a configuration change, not a code change.
- Self-serve sign-up exists: a pharmacist creates their own pharmacy account.
- Undecided: the product's public name. The app title is "Ontario Minor Ailments CDST"; the customer refers to it as "the CDST". No logo exists.

## Brand Commitments

Clinical, calm, trustworthy. Authoritative without being sterile. A trusted colleague guiding through a protocol, not a bureaucrat enforcing rules. Warmth comes from competence and clarity.

## Evidence on Hand

- The 19 clinical cards (`../Ontario-Minor-Ailments-Cards/`) are the source of truth for clinical content.
- No testimonials, customer logos, usage numbers, or case studies exist. None may be invented for the landing page.
- No product photography or screenshots have been produced for marketing.

## Product Principles

1. Clarity over elegance. Every screen has one job.
2. Progressive disclosure. Show only what is needed at each step.
3. Fail safe, not fail loud.
4. Print-ready by default. The document is the deliverable.

## Accessibility & Inclusion

WCAG 2.1 AA minimum. High contrast for fluorescent pharmacy lighting; large touch targets for counter tablets; reduced motion respected; no colour-only indicators for critical states.
