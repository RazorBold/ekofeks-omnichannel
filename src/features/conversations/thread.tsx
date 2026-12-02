import { Star } from "lucide-react";

import { fmtWhen } from "@/lib/format";

type Message = {
  id: string;
  senderType: "customer" | "agent" | "system";
  body: string;
  sentAt: Date;
  staffName: string | null;
};

/** Isi percakapan: customer di kiri, agent di kanan, pesan otomatis di tengah. */
export function ThreadMessages({ messages, customerName }: { messages: Message[]; customerName: string }) {
  return (
    <ol className="space-y-3">
      {messages.map((m) => {
        if (m.senderType === "system") {
          return (
            <li key={m.id} className="flex justify-center">
              <p className="max-w-md rounded-lg bg-surface-muted px-3 py-1.5 text-center text-xs text-muted">
                Pesan otomatis · {m.body}
              </p>
            </li>
          );
        }
        const mine = m.senderType === "agent";
        const isRating = !mine && /^★+/.test(m.body);
        return (
          <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
              <div
                className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                  mine ? "rounded-br-md bg-rail text-rail-text" : "rounded-bl-md border border-border bg-surface"
                }`}
              >
                {isRating ? (
                  <span className="flex items-center gap-1 font-medium">
                    {Array.from({ length: m.body.match(/^★+/)?.[0].length ?? 0 }, (_, i) => (
                      <Star key={i} className="size-4 fill-warn text-warn" aria-hidden />
                    ))}
                    <span className="sr-only">{m.body}</span>
                  </span>
                ) : (
                  <span className="whitespace-pre-wrap">{m.body}</span>
                )}
              </div>
              <span className="mt-1 px-1 text-[11px] text-muted">
                {mine ? (m.staffName ?? "Agent") : customerName} · {fmtWhen(m.sentAt)}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
