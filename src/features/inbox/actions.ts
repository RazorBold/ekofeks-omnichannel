"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { safe, type ActionResult } from "@/lib/action-result";

import {
  addCustomerMessage,
  closeConversation,
  reassignConversation,
  replyAsAgent,
  simulateInbound,
  submitRating,
  takeConversation,
} from "@/server/services/conversations";
import { getDb, schema as s } from "@/server/db";
import { canSupervise, getCurrentStaff } from "@/server/session";
import { eq } from "drizzle-orm";

const uuid = z.string().uuid();
const text = z.string().trim().min(1, "Pesan tidak boleh kosong").max(4000);

async function requireStaff() {
  const me = await getCurrentStaff();
  if (!me) throw new Error("Belum ada staff. Isi data contoh atau tambah staff dulu.");
  return me;
}

/** Agent hanya boleh menyentuh chat miliknya atau chat di antrean; supervisor/admin boleh semua. */
async function assertCanHandle(conversationId: string) {
  const me = await requireStaff();
  if (canSupervise(me)) return me;
  const [conv] = await getDb()
    .select({ status: s.conversations.status, staffId: s.conversations.assignedStaffId })
    .from(s.conversations)
    .where(eq(s.conversations.id, conversationId))
    .limit(1);
  if (!conv) throw new Error("Percakapan tidak ditemukan");
  if (conv.status === "queued" || conv.staffId === me.id) return me;
  throw new Error("Chat ini dipegang agent lain");
}

export async function simulateInboundAction(formData: FormData): Promise<ActionResult> {
  return safe(async () => {
    const input = z
      .object({
        customerId: z.string().optional(),
        name: z.string().trim().max(120).optional(),
        phone: z.string().trim().max(20).optional(),
        email: z.string().trim().max(160).optional(),
        channel: z.enum(["whatsapp", "email"]),
        brandId: uuid,
        text,
      })
      .parse(Object.fromEntries(formData));
    const existing = input.customerId && input.customerId !== "baru" ? input.customerId : undefined;
    if (!existing && !input.name && !input.phone && !input.email) throw new Error("Isi nama atau nomor customer baru");
    const { conversationId } = await simulateInbound({
      customerId: existing,
      name: existing ? undefined : input.name,
      phone: existing ? undefined : input.phone || `628${Math.floor(1e9 + Math.random() * 9e9)}`,
      email: existing ? undefined : input.email,
      channel: input.channel,
      brandId: input.brandId,
      text: input.text,
    });
    redirect(`/inbox?tab=semua&c=${conversationId}`);
  });
}

export async function takeAction(formData: FormData): Promise<ActionResult> {
  return safe(async () => {
    const id = uuid.parse(formData.get("conversationId"));
    const me = await assertCanHandle(id);
    await takeConversation(id, me.id);
    redirect(`/inbox?tab=saya&c=${id}`);
  });
}

export async function replyAction(formData: FormData): Promise<ActionResult> {
  return safe(async () => {
    const id = uuid.parse(formData.get("conversationId"));
    const body = text.parse(formData.get("body"));
    const me = await assertCanHandle(id);
    await replyAsAgent(id, me.id, body);
    refresh();
  });
}

export async function customerReplyAction(formData: FormData): Promise<ActionResult> {
  return safe(async () => {
    const id = uuid.parse(formData.get("conversationId"));
    await addCustomerMessage(id, text.parse(formData.get("body")));
    refresh();
  });
}

export async function closeAction(formData: FormData): Promise<ActionResult> {
  return safe(async () => {
    const id = uuid.parse(formData.get("conversationId"));
    await assertCanHandle(id);
    const labelId = uuid.parse(formData.get("labelId"));
    const brandRaw = formData.get("brandId");
    await closeConversation(id, { labelId, brandId: brandRaw ? uuid.parse(brandRaw) : undefined });
    refresh();
  });
}

export async function rateAction(formData: FormData): Promise<ActionResult> {
  return safe(async () => {
    const id = uuid.parse(formData.get("conversationId"));
    const score = z.coerce.number().int().min(1).max(5).parse(formData.get("score"));
    await submitRating(id, score);
    refresh();
  });
}

export async function reassignAction(formData: FormData): Promise<ActionResult> {
  return safe(async () => {
    const me = await requireStaff();
    if (!canSupervise(me)) throw new Error("Hanya supervisor yang bisa memindahkan chat");
    await reassignConversation(uuid.parse(formData.get("conversationId")), uuid.parse(formData.get("staffId")));
    refresh();
  });
}
