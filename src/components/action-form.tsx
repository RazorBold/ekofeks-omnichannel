"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";

import type { ActionResult } from "@/lib/action-result";

/**
 * Form untuk server action yang menampilkan pesan error di tempat (bukan halaman error),
 * dan bisa dikosongkan setelah berhasil.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  successText,
}: {
  action: (fd: FormData) => Promise<ActionResult>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  successText?: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  return (
    <form
      ref={ref}
      aria-busy={pending}
      action={(fd) =>
        start(async () => {
          setError(null);
          setDone(false);
          const res = await action(fd);
          if (!res.ok) return setError(res.error);
          if (resetOnSuccess) ref.current?.reset();
          setDone(true);
        })
      }
    >
      <fieldset disabled={pending} className={`m-0 min-w-0 border-0 p-0 ${className ?? ""}`}>
        {children}
      </fieldset>
      {error && <p className="mt-2 text-xs text-bad">{error}</p>}
      {done && successText && !error && <p className="mt-2 text-xs text-good">{successText}</p>}
    </form>
  );
}
