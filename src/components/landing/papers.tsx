import { cn } from "@/lib/utils"

/** Sample prescription and prescriber notification, drawn as static sheets. */
const label = "text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground"
const value = "mt-0.5 text-[14px] font-semibold leading-snug sm:text-[15px]"
const valueSm = cn(value, "font-medium sm:text-[13.5px]")

function Head({
  title,
  sub,
  tag,
}: {
  title: string
  sub: string
  tag: string
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b-2 border-primary pb-3">
      <div>
        <h2 className="text-[18px] leading-tight font-bold tracking-tight sm:text-[20px]">{title}</h2>
        <p className="mt-1 text-[11px] text-muted-foreground">{sub}</p>
      </div>
      <span className="shrink-0 rounded border-[1.5px] border-primary px-2 py-1 text-xs font-bold tracking-[0.07em] text-primary [font-family:var(--font-geist-sans)]">
        {tag}
      </span>
    </header>
  )
}

function Row({ l, children, className }: { l: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mt-4", className)}>
      <div className={label}>{l}</div>
      <div className={valueSm}>{children}</div>
    </div>
  )
}

export function PrescriptionSheet() {
  return (
    <>
      <Head
        title="Minor ailment prescription"
        sub="O. Reg. 256/24 · Sample Pharmacy, Kingston"
        tag="Sample"
      />
      <Row l="Patient">Jordan Ellis · 14 Mar 1988</Row>
      <Row l="Address" className="hidden sm:block">42 King St W, Kingston, ON · 613-555-0123</Row>
      <Row l="Pharmacist">
        A. Rahman, PharmD · OCP 12345678 · Assessed 12 Nov 2026
      </Row>
      <div className="mt-5 border-t border-border pt-4">
        <div className={label}>Rx</div>
        <div className="mt-1 text-[21px] leading-tight font-bold">Nitrofurantoin 100 mg</div>
        <div className={valueSm}>Take 1 capsule by mouth twice daily for 5 days</div>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <div>
            <div className={label}>Quantity</div>
            <div className={valueSm}>10 capsules</div>
          </div>
          <div>
            <div className={label}>Refills</div>
            <div className={valueSm}>0</div>
          </div>
        </div>
      </div>
      <div className="mt-3">
        <div className={label}>Minor ailment assessed</div>
        <div className={valueSm}>Urinary tract infection (uncomplicated)</div>
      </div>
      <div className="mt-auto">
        <p className="mb-2 text-[9.5px] leading-snug text-muted-foreground">
          Allergy, interaction and pregnancy screening are done in the pharmacy management system.
        </p>
        <div className="border-t border-foreground pt-1.5 text-[11px] text-muted-foreground">
          Pharmacist signature
        </div>
      </div>
    </>
  )
}

export function LetterSheet() {
  return (
    <>
      <Head
        title="Notification to prescriber"
        sub="Confidential · fax transmission · Sample"
        tag="Sample"
      />
      <Row l="To">Dr. L. Nguyen · 800 Princess St, Kingston · 613-555-0188</Row>
      <Row l="Re">Jordan Ellis · 14 Mar 1988 · 12 Nov 2026</Row>
      <div className="mt-5 border-t border-border pt-4">
        <div className={label}>Assessment</div>
        <div className={valueSm}>
          Uncomplicated urinary tract infection. Red flags screened: none present.
        </div>
      </div>
      <Row l="Prescribed">
        Nitrofurantoin 100 mg, 1 capsule twice daily for 5 days. Quantity 10, no refills.
      </Row>
      <Row l="Follow-up advised">
        Return if there is no improvement in 48 to 72 hours, if symptoms worsen, or if
        systemic symptoms develop.
      </Row>
      <div className="mt-auto">
        <p className="mb-2 text-[9.5px] leading-snug text-muted-foreground">
          Allergy, interaction and pregnancy screening are done in the pharmacy management system.
        </p>
        <div className="border-t border-foreground pt-1.5 text-[11px] text-muted-foreground">
          A. Rahman, PharmD · Pharmacist signature
        </div>
      </div>
    </>
  )
}
