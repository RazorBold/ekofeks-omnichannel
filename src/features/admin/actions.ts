"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { safe, type ActionResult } from "@/lib/action-result";

import {
  createBrand,
  createLabel,
  createPrincipal,
  setLabelActive,
  updateBrand,
  updatePrincipal,
} from "@/server/services/catalog";
import { saveSettings } from "@/server/services/settings";
import { createStaff, setOnline, updateStaff } from "@/server/services/staff";
import { canAdminister, getCurrentStaff } from "@/server/session";

async function requireAdmin() {
  const me = await getCurrentStaff();
  if (!canAdminister(me)) throw new Error("Hanya admin atau supervisor yang bisa mengubah ini");
  return me!;
}

const uuid = z.string().uuid();
const name = z.string().trim().min(1, "Nama wajib diisi").max(120);
const optionalEmail = z
  .string()
  .trim()
  .max(160)
  .transform((v) => (v === "" ? null : v))
  .pipe(z.string().email("Email tidak valid").nullable());

// ---------- Brand & principal (F-02) ----------

export async function createBrandAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await createBrand({
      name: name.parse(fd.get("name")),
      principalId: uuid.parse(fd.get("principalId")),
      menuOrder: z.coerce.number().int().min(0).max(999).parse(fd.get("menuOrder") || 0),
    });
    refresh();
  });
}

export async function updateBrandAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await updateBrand(uuid.parse(fd.get("id")), {
      name: name.parse(fd.get("name")),
      principalId: uuid.parse(fd.get("principalId")),
      menuOrder: z.coerce.number().int().min(0).max(999).parse(fd.get("menuOrder") || 0),
      isActive: fd.get("isActive") === "on",
    });
    refresh();
  });
}

export async function createPrincipalAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await createPrincipal({ name: name.parse(fd.get("name")), contactEmail: optionalEmail.parse(fd.get("contactEmail") ?? "") });
    refresh();
  });
}

export async function updatePrincipalAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await updatePrincipal(uuid.parse(fd.get("id")), {
      name: name.parse(fd.get("name")),
      contactEmail: optionalEmail.parse(fd.get("contactEmail") ?? ""),
    });
    refresh();
  });
}

// ---------- Staff (F-03) ----------

const staffInput = (fd: FormData) => ({
  name: name.parse(fd.get("name")),
  email: z.string().trim().email("Email tidak valid").parse(fd.get("email")),
  role: z.enum(["admin", "supervisor", "agent"]).parse(fd.get("role")),
  maxActiveChats: z.coerce.number().int().min(1).max(50).parse(fd.get("maxActiveChats") || 8),
  brandIds: fd.getAll("brandIds").map((v) => uuid.parse(v)),
});

export async function createStaffAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await createStaff(staffInput(fd));
    refresh();
  });
}

export async function updateStaffAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await updateStaff(uuid.parse(fd.get("id")), { ...staffInput(fd), isActive: fd.get("isActive") === "on" });
    refresh();
  });
}

export async function setStaffOnlineAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await setOnline(uuid.parse(fd.get("id")), fd.get("online") === "1");
    refresh();
  });
}

// ---------- Pengaturan (F-10, F-11, F-14, F-17) ----------

export async function saveSettingsAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    const openHour = z.coerce.number().int().min(0).max(23).parse(fd.get("openHour"));
    const closeHour = z.coerce.number().int().min(1).max(24).parse(fd.get("closeHour"));
    if (closeHour <= openHour) throw new Error("Jam tutup harus setelah jam buka");
    await saveSettings({
      businessHours: {
        workDays: fd.getAll("workDays").map((d) => z.coerce.number().int().min(0).max(6).parse(d)),
        openHour,
        closeHour,
      },
      alertMinutes: z.coerce.number().int().min(1).max(240).parse(fd.get("alertMinutes")),
      menuText: z.string().trim().min(1).max(1024).parse(fd.get("menuText")),
      ratingText: z.string().trim().min(1).max(1024).parse(fd.get("ratingText")),
      offHoursText: z.string().trim().min(1).max(1024).parse(fd.get("offHoursText")),
    });
    refresh();
  });
}

export async function createLabelAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await createLabel(z.string().trim().min(1).max(60).parse(fd.get("name")));
    refresh();
  });
}

export async function toggleLabelAction(fd: FormData): Promise<ActionResult> {
  return safe(async () => {
    await requireAdmin();
    await setLabelActive(uuid.parse(fd.get("id")), fd.get("active") === "1");
    refresh();
  });
}
