"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PersonAvatar, type Face } from "@/components/vybe/person-avatar";
import type { PlanPerson } from "@/lib/plans";
import { cancelPlanAction, leavePlanAction, requestToJoinAction, respondAction, type Result } from "../actions";

function useAction() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<Result>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.message);
      setError(null);
      after?.();
      router.refresh();
    });
  const errorEl = error && (
    <p role="alert" className="mt-2 text-sm text-destructive">
      {error}
    </p>
  );
  return { run, pending, errorEl };
}

export function JoinPanel({ planId, status, full }: { planId: string; status: PlanPerson["status"] | "declined" | "left" | null; full: boolean }) {
  const [note, setNote] = useState("");
  const { run, pending, errorEl } = useAction();

  if (status === "in") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-medium text-violet">You&apos;re in the crew 🎉</p>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => confirm("Leave this crew?") && run(() => leavePlanAction(planId))}>
          Leave crew
        </Button>
        {errorEl}
      </div>
    );
  }
  if (status === "requested") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Request sent. The host will let you know.</p>
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => leavePlanAction(planId))}>
          Withdraw
        </Button>
        {errorEl}
      </div>
    );
  }
  if (status === "declined") {
    return <p className="text-sm text-muted-foreground">The host has picked their crew for this one. Plenty more plans out there!</p>;
  }
  if (full) return <p className="text-sm text-muted-foreground">This crew is full.</p>;

  return (
    <div>
      <label htmlFor="join-note" className="text-sm font-medium">
        Ask to join
      </label>
      <Textarea
        id="join-note"
        value={note}
        onChange={(e) => setNote(e.currentTarget.value)}
        maxLength={200}
        rows={2}
        placeholder="A line about you. e.g. 'Done this trail twice, happy to drive, will bring snacks.'"
        className="mt-2 rounded-xl text-base"
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{note.length}/200 · only the host sees this</span>
        <Button disabled={pending} onClick={() => run(() => requestToJoinAction(planId, note))}>
          {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          I&apos;m in
        </Button>
      </div>
      {errorEl}
    </div>
  );
}

export function HostControls({ planId }: { planId: string }) {
  const { run, pending, errorEl } = useAction();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">You&apos;re hosting. Choose your crew from the requests below.</p>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => confirm("Cancel this plan? Your crew will be notified.") && run(() => cancelPlanAction(planId))}
      >
        Cancel plan
      </Button>
      {errorEl}
    </div>
  );
}

export function RequestList({
  planId,
  requests,
  faces,
  full,
}: {
  planId: string;
  requests: PlanPerson[];
  faces: Record<string, Face>;
  full: boolean;
}) {
  const { run, pending, errorEl } = useAction();
  return (
    <section aria-labelledby="requests-h" className="glass rounded-3xl p-6">
      <h2 id="requests-h" className="font-heading text-lg font-semibold">
        Requests {requests.length > 0 && <span className="text-muted-foreground">({requests.length})</span>}
      </h2>
      {requests.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No requests yet. They&apos;ll show up here, and you&apos;ll get a notification.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {requests.map((r) => (
            <li key={r.userId} className="flex items-start gap-3">
              <PersonAvatar id={r.userId} face={faces[r.userId]} className="size-10" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{r.nickname}</p>
                {r.note && <p className="mt-0.5 text-sm text-muted-foreground">&ldquo;{r.note}&rdquo;</p>}
              </div>
              <div className="flex gap-1.5">
                <Button
                  size="icon"
                  disabled={pending || full}
                  onClick={() => run(() => respondAction(planId, r.userId, true))}
                  aria-label={`Accept ${r.nickname}`}
                  title={full ? "Crew is full" : undefined}
                >
                  <Check aria-hidden="true" />
                </Button>
                <Button size="icon" variant="outline" disabled={pending} onClick={() => run(() => respondAction(planId, r.userId, false))} aria-label={`Decline ${r.nickname}`}>
                  <X aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {errorEl}
    </section>
  );
}
