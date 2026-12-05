"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ClipboardList, Menu, ShieldAlert, X, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface SidebarNavItem {
  label: string
  description: string
  href: string
  icon: LucideIcon
  isActive: (pathname: string) => boolean
}

export const NAV_ITEMS: SidebarNavItem[] = [
  {
    label: "Assessments & Prescribing",
    description: "Minor ailments, vaccines & Rx",
    href: "/assess",
    icon: ClipboardList,
    isActive: (pathname: string) =>
      pathname === "/assess" ||
      pathname.startsWith("/assess/") ||
      pathname === "/vaccinate" ||
      pathname.startsWith("/vaccinate/") ||
      pathname === "/adapt" ||
      pathname === "/renew",
  },
  {
    label: "Incident Reporting",
    description: "Medication & safety events",
    href: "/incidents",
    icon: ShieldAlert,
    isActive: (pathname: string) =>
      pathname === "/incidents" || pathname.startsWith("/incidents/"),
  },
]

function SidebarBrand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/assess"
      prefetch={true}
      onClick={onNavigate}
      className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-sidebar-accent/60"
    >
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-xs font-bold tracking-tight text-sidebar-primary-foreground">
        Rx
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-bold leading-tight tracking-tight">
          Ontario CDST
        </div>
        <div className="truncate text-[11px] text-muted-foreground">
          Clinical Decision Support
        </div>
      </div>
    </Link>
  )
}

function SidebarNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname() ?? ""

  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const active = item.isActive(pathname)

        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon
              className={cn(
                "mt-0.5 size-4 shrink-0",
                active ? "text-sidebar-primary" : "text-muted-foreground",
              )}
            />
            <div className="min-w-0">
              <div className="leading-snug">{item.label}</div>
              <div className="text-[11px] font-normal text-muted-foreground">
                {item.description}
              </div>
            </div>
          </Link>
        )
      })}
    </nav>
  )
}

export function AppSidebar() {
  return (
    <aside
      aria-label="Primary navigation"
      className="sticky top-0 hidden h-screen border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex md:w-64 md:shrink-0 md:flex-col"
    >
      <div className="border-b border-sidebar-border px-3 py-3.5">
        <SidebarBrand />
      </div>
      <SidebarNavLinks />
    </aside>
  )
}

export function MobileNavButton() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open])

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Open navigation"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu className="size-4" />
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Primary navigation"
            className="relative z-10 flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-sidebar-border px-3 py-3.5">
              <SidebarBrand onNavigate={() => setOpen(false)} />
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close navigation"
                onClick={() => setOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <SidebarNavLinks onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  )
}
