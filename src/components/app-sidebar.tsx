"use client";

import { Inbox, LayoutDashboard, MessagesSquare, Settings, Tags, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { SynonaMark } from "./synona-mark";

const NAV: { href: string; label: string; icon: typeof Inbox; soon?: boolean }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/percakapan", label: "Percakapan", icon: MessagesSquare },
  { href: "/brand", label: "Brand & principal", icon: Tags },
  { href: "/agent", label: "Agent", icon: Users },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];

function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Menu utama" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:pb-0">
      {NAV.map(({ href, label, icon: Icon, soon }) => {
        const active = pathname.startsWith(href);
        if (soon) {
          return (
            <span
              key={href}
              className="flex shrink-0 cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm text-rail-muted"
              title="Segera hadir"
            >
              <Icon className="size-4.5" aria-hidden />
              {label}
              <span className="ml-auto hidden rounded bg-rail-raised px-1.5 py-0.5 text-[11px] lg:inline">
                Segera
              </span>
            </span>
          );
        }
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active ? "bg-rail-raised text-rail-text" : "text-rail-muted hover:bg-rail-raised hover:text-rail-text"
            }`}
          >
            <Icon className={`size-4.5 ${active ? "text-mark" : ""}`} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppSidebar({ footer }: { footer?: ReactNode }) {
  return (
    <aside className="flex shrink-0 flex-col bg-rail text-rail-text lg:sticky lg:top-0 lg:h-dvh lg:w-64">
      <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
        <SynonaMark />
        <div className="leading-tight">
          <p className="font-display text-xl font-bold tracking-tight">Synona</p>
          <p className="text-xs text-rail-muted">Ekofeks</p>
        </div>
      </div>

      <Suspense fallback={<NavLinks pathname="" />}>
        <ActiveNav />
      </Suspense>

      <div className="hidden border-t border-rail-raised p-4 lg:block">
        {footer}
        <p className="mt-4 rounded-md bg-rail-raised px-3 py-2 text-xs text-rail-muted">
          Prototipe dengan data dummy. Angka belum mewakili kondisi asli.
        </p>
      </div>
    </aside>
  );
}
