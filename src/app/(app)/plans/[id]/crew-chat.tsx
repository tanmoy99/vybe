"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Flag, LoaderCircle, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ReportDialog } from "@/components/vybe/report-dialog";
import type { PlanMessage } from "@/lib/plans";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { sendPlanMessageAction } from "../actions";

export function CrewChat({
  planId,
  me,
  names,
  initialMessages,
  closed: initiallyClosed,
}: {
  planId: string;
  me: string;
  names: Record<string, string>;
  initialMessages: PlanMessage[];
  closed: boolean;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState(initiallyClosed);
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  // Realtime: RLS only delivers rows to current crew members.
  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      channel = supabase
        .channel(`plan:${planId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "plan_messages", filter: `plan_id=eq.${planId}` }, (payload) => {
          const m = payload.new as PlanMessage;
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        })
        .subscribe();
    })();
    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [planId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function send() {
    const body = draft.trim();
    if (!body) return;
    start(async () => {
      const r = await sendPlanMessageAction(planId, body);
      if (!r.ok) {
        setError(r.message);
        if (/closed/.test(r.message)) setClosed(true);
        return;
      }
      setError(null);
      setDraft("");
      if (r.id) {
        const id = r.id;
        setMessages((prev) => (prev.some((x) => x.id === id) ? prev : [...prev, { id, sender_id: me, body, created_at: new Date().toISOString() }]));
      }
    });
  }

  return (
    <section aria-labelledby="chat-h" className="glass flex h-[70dvh] flex-col rounded-3xl p-4 lg:sticky lg:top-24">
      <h2 id="chat-h" className="border-b border-white/5 px-2 pb-3 font-heading text-lg font-semibold">
        Crew chat
      </h2>
      <div className="flex-1 space-y-2 overflow-y-auto px-1 py-4" role="log" aria-live="polite" aria-label="Crew messages">
        {messages.length === 0 && (
          <p className="mx-auto max-w-xs py-10 text-center text-sm text-muted-foreground">
            Say hi to the crew! Sort out the meeting point, who&apos;s driving and what to bring.
          </p>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === me;
          const showName = !mine && messages[i - 1]?.sender_id !== m.sender_id;
          const name = names[m.sender_id] ?? "Former crew member";
          return (
            <div key={m.id} className={cn("group flex flex-col", mine ? "items-end" : "items-start")}>
              {showName && <span className="mb-0.5 px-2 text-xs text-muted-foreground">{name}</span>}
              <div className="flex items-end gap-1">
                <p
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2 break-words whitespace-pre-wrap",
                    mine ? "rounded-br-md bg-violet text-primary-foreground" : "rounded-bl-md bg-surface-2",
                  )}
                >
                  {m.body}
                  <span className="sr-only">
                    {mine ? " (you)" : ` (${name})`}, {new Date(m.created_at).toLocaleTimeString()}
                  </span>
                </p>
                {!mine && (
                  <ReportDialog
                    targetType="user"
                    targetId={m.sender_id}
                    trigger={
                      <button
                        type="button"
                        className="rounded-full p-1 text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label={`Report ${name}`}
                      >
                        <Flag className="size-3.5" aria-hidden="true" />
                      </button>
                    }
                  />
                )}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {closed ? (
        <p className="rounded-2xl border border-white/10 p-4 text-center text-sm text-muted-foreground">This plan was cancelled, so the chat is closed.</p>
      ) : (
        <form
          className="flex items-end gap-2 border-t border-white/5 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label htmlFor="crew-message" className="sr-only">
            Message the crew
          </label>
          <Textarea
            id="crew-message"
            value={draft}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            maxLength={2000}
            rows={1}
            placeholder="Message the crew"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl text-base"
          />
          <Button type="submit" size="icon" disabled={pending || !draft.trim()} aria-label="Send">
            {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <SendHorizontal aria-hidden="true" />}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="pt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
