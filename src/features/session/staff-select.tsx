"use client";

import { useRef } from "react";

import { switchStaff } from "./actions";

export function StaffSelect({ currentId, options }: { currentId: string; options: { id: string; label: string }[] }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={switchStaff}>
      <label className="mb-1 block text-[11px] text-rail-muted" htmlFor="staff-switch">
        Masuk sebagai (demo)
      </label>
      <select
        id="staff-switch"
        name="staffId"
        defaultValue={currentId}
        onChange={() => form.current?.requestSubmit()}
        className="h-8 w-full rounded-md border border-rail-raised bg-rail-raised px-2 text-xs text-rail-text focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </form>
  );
}
