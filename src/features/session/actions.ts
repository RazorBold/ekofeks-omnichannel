"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { setOnline } from "@/server/services/staff";
import { getCurrentStaff, STAFF_COOKIE } from "@/server/session";

export async function switchStaff(formData: FormData) {
  const id = z.string().uuid().parse(formData.get("staffId"));
  (await cookies()).set(STAFF_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  refresh();
}

export async function toggleMyOnline() {
  const me = await getCurrentStaff();
  if (!me) return;
  await setOnline(me.id, !me.isOnline);
  refresh();
}
