import { Suspense } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { StaffSwitcher } from "@/features/session/staff-switcher";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col lg:flex-row">
      <AppSidebar
        footer={
          <Suspense fallback={<div className="h-20 animate-pulse rounded-lg bg-rail-raised" />}>
            <StaffSwitcher />
          </Suspense>
        }
      />
      <main className="min-w-0 flex-1 px-5 py-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-[1280px]">{children}</div>
      </main>
    </div>
  );
}
