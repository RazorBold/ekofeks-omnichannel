"use client";

import { Send, Star } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { buttonClass, textareaClass } from "@/components/ui";
import type { ActionResult } from "@/lib/action-result";

import { customerReplyAction, rateAction, replyAction } from "../actions";

function useSubmit(action: (fd: FormData) => Promise<ActionResult>) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fd: FormData, after?: () => void) =>
    start(async () => {
      setError(null);
      const res = await action(fd);
      if (!res.ok) return setError(res.error);
      after?.();
    });
  return { pending, error, run };
}

/** Kotak balasan agent. Enter mengirim, Shift+Enter baris baru. F-07 */
export function ReplyBox({ conversationId }: { conversationId: string }) {
  const form = useRef<HTMLFormElement>(null);
  const { pending, error, run } = useSubmit(replyAction);
  return (
    <form
      ref={form}
      action={(fd) => run(fd, () => form.current?.reset())}
      className="border-t border-border bg-surface p-3"
    >
      <input type="hidden" name="conversationId" value={conversationId} />
      <div className="flex items-end gap-2">
        <textarea
          name="body"
          rows={2}
          required
          placeholder="Tulis balasan…"
          className={`${textareaClass} resize-none`}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              form.current?.requestSubmit();
            }
          }}
        />
        <button type="submit" disabled={pending} className={buttonClass("primary")} aria-label="Kirim balasan">
          <Send className="size-4" aria-hidden />
          Kirim
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-bad">{error}</p>}
    </form>
  );
}

/** Simulasi pesan dari customer (pengganti WhatsApp asli selama prototipe) */
export function CustomerReplyBox({ conversationId }: { conversationId: string }) {
  const form = useRef<HTMLFormElement>(null);
  const { pending, error, run } = useSubmit(customerReplyAction);
  return (
    <form ref={form} action={(fd) => run(fd, () => form.current?.reset())} className="flex gap-2">
      <input type="hidden" name="conversationId" value={conversationId} />
      <input
        name="body"
        required
        placeholder="Ketik pesan sebagai customer…"
        className="h-8 min-w-0 flex-1 rounded-lg border border-dashed border-border bg-surface px-3 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      <button type="submit" disabled={pending} className={buttonClass("secondary", "sm")}>
        Kirim sebagai customer
      </button>
      {error && <p className="text-xs text-bad">{error}</p>}
    </form>
  );
}

/** Simulasi customer menekan tombol bintang di WhatsApp. F-11 */
export function RatingSimulator({ conversationId }: { conversationId: string }) {
  const { pending, error, run } = useSubmit(rateAction);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted">Simulasi rating dari customer:</span>
      {[1, 2, 3, 4, 5].map((score) => (
        <form key={score} action={(fd) => run(fd)}>
          <input type="hidden" name="conversationId" value={conversationId} />
          <input type="hidden" name="score" value={score} />
          <button
            type="submit"
            disabled={pending}
            className={`${buttonClass("secondary", "sm")} ${score <= 2 ? "text-bad" : ""}`}
            aria-label={`Beri ${score} bintang`}
          >
            {score} <Star className="size-3" aria-hidden />
          </button>
        </form>
      ))}
      {error && <p className="text-xs text-bad">{error}</p>}
    </div>
  );
}
