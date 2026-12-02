"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Muat ulang data server secara berkala (pengganti WebSocket selama prototipe).
 * Berhenti saat tab tidak terlihat supaya tidak membebani database.
 */
export function AutoRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
