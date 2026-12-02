import Link from "next/link";

const NAV = [
  { href: "/dashboard", label: "Dashboard", ready: true },
  { href: "#", label: "Inbox", ready: false },
  { href: "#", label: "Brand & agent", ready: false },
];

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-8 px-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="grid size-7 place-items-center rounded-md bg-accent text-xs font-bold text-white">EK</span>
            Ekofeks CS
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {NAV.map((item) =>
              item.ready ? (
                <Link
                  key={item.label}
                  href={item.href}
                  className="rounded-md bg-accent-soft px-3 py-1.5 font-medium text-accent"
                >
                  {item.label}
                </Link>
              ) : (
                <span key={item.label} className="cursor-not-allowed px-3 py-1.5 text-muted" title="Segera hadir">
                  {item.label}
                </span>
              ),
            )}
          </nav>
          <span className="ml-auto rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
            Prototipe · data dummy
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
