"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarDays, LoaderCircle, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TextField } from "@/components/vybe/form";
import type { EventItem } from "@/lib/communities";
import { cn } from "@/lib/utils";
import { createEventAction, rsvpAction } from "../actions";

export function EventCard({ event, canRsvp, showCommunity = false }: { event: EventItem; canRsvp: boolean; showCommunity?: boolean }) {
  const [status, setStatus] = useState(event.myStatus);
  const [counts, setCounts] = useState({ going: event.going, interested: event.interested });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const full = event.capacity !== null && counts.going >= event.capacity && status !== "going";

  function set(next: "going" | "interested" | null) {
    start(async () => {
      const r = await rsvpAction(event.id, next);
      if (!r.ok) return setError(r.message);
      setError(null);
      setCounts((c) => ({
        going: c.going + (next === "going" ? 1 : 0) - (status === "going" ? 1 : 0),
        interested: c.interested + (next === "interested" ? 1 : 0) - (status === "interested" ? 1 : 0),
      }));
      setStatus(next);
    });
  }

  const start_ = new Date(event.startsAt);
  return (
    <article className="glass rounded-3xl p-5">
      <div className="flex gap-4">
        <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-violet/15 text-violet">
          <span className="text-xs uppercase">{start_.toLocaleDateString("en-AU", { month: "short" })}</span>
          <span className="font-heading text-xl leading-none font-semibold">{start_.getDate()}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-lg font-semibold">{event.title}</h3>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {start_.toLocaleString("en-AU", { weekday: "short", hour: "numeric", minute: "2-digit" })}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              {event.areaLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" aria-hidden="true" />
              {counts.going} going{event.capacity ? ` of ${event.capacity}` : ""} · {counts.interested} interested
            </span>
          </p>
          {showCommunity && (
            <Link href={`/communities/${event.communitySlug}`} className="mt-1 inline-block text-sm text-violet hover:underline">
              {event.communityName}
            </Link>
          )}
          {event.description && <p className="mt-3 text-sm whitespace-pre-wrap">{event.description}</p>}
        </div>
      </div>
      {canRsvp ? (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="RSVP">
          <Button size="sm" variant={status === "going" ? "default" : "outline"} disabled={pending || full} onClick={() => set(status === "going" ? null : "going")} aria-pressed={status === "going"}>
            {full ? "Full" : "Going"}
          </Button>
          <Button size="sm" variant={status === "interested" ? "default" : "outline"} disabled={pending} onClick={() => set(status === "interested" ? null : "interested")} aria-pressed={status === "interested"}>
            Interested
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted-foreground">Join the community to RSVP.</p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Meet in public places. Exact meeting points are shared by the host closer to the day.</p>
    </article>
  );
}

export function EventComposer({ communityId, slug, onDone }: { communityId: string; slug: string; onDone: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState({ title: "", description: "", area: "", date: "", time: "18:00", capacity: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    start(async () => {
      // Interpreted in the member's local time zone (Sydney for the launch audience).
      const startsAt = form.date ? new Date(`${form.date}T${form.time || "18:00"}`).toISOString() : "";
      const r = await createEventAction({
        communityId,
        slug,
        title: form.title,
        description: form.description,
        area: form.area,
        startsAt,
        capacity: form.capacity ? Number(form.capacity) : null,
      });
      if (!r.ok) return setError(r.message);
      router.refresh();
      onDone();
    });
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.currentTarget.value; // read now: currentTarget is null by the time the updater runs
    setForm((f) => ({ ...f, [k]: value }));
  };

  return (
    <section aria-label="Plan an event" className="rounded-3xl border border-violet/30 bg-violet/5 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="title" label="Title" value={form.title} onChange={set("title")} maxLength={100} className="sm:col-span-2" />
        <TextField name="area" label="Broad area" placeholder="e.g. Inner West, Parramatta, Online" hint="Never an address. Share exact spots with attendees later." value={form.area} onChange={set("area")} maxLength={60} className="sm:col-span-2" />
        <TextField name="date" label="Date" type="date" value={form.date} onChange={set("date")} />
        <TextField name="time" label="Time" type="time" value={form.time} onChange={set("time")} />
        <TextField name="capacity" label="Capacity (optional)" type="number" inputMode="numeric" min={2} max={500} value={form.capacity} onChange={set("capacity")} />
        <label className="space-y-2 text-sm sm:col-span-2">
          <span className="font-medium">Description (optional)</span>
          <Textarea value={form.description} onChange={set("description")} maxLength={1500} rows={3} className="rounded-xl text-base" />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className={cn("mt-4 flex justify-end gap-2")}>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={pending}>
          {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          Create event
        </Button>
      </div>
    </section>
  );
}
