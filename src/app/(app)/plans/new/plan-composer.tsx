"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LoaderCircle, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TextField } from "@/components/vybe/form";
import { PLAN_KINDS, SUGGESTED_TAGS, planKind, type PlanKind } from "@/lib/plan-kinds";
import { cn } from "@/lib/utils";
import { createPlanAction } from "../actions";

export function PlanComposer({ initialKind }: { initialKind: PlanKind }) {
  const router = useRouter();
  const [kind, setKind] = useState<PlanKind>(initialKind);
  const [form, setForm] = useState({ title: "", pitch: "", area: "", date: "", time: "10:00" });
  const [crew, setCrew] = useState(4);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.currentTarget.value; // read now: currentTarget is null by the time the updater runs
    setForm((f) => ({ ...f, [k]: value }));
  };

  function toggleTag(t: string) {
    const tag = t.trim().toLowerCase().slice(0, 24);
    if (!tag) return;
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : prev.length >= 5 ? prev : [...prev, tag]));
  }

  function submit() {
    start(async () => {
      // Interpreted in the member's local time zone (Sydney for the launch audience).
      const startsAt = form.date ? new Date(`${form.date}T${form.time || "10:00"}`).toISOString() : "";
      const r = await createPlanAction({ kind, ...form, startsAt, crewSize: crew, tags });
      if (!r.ok || !r.id) return setError(r.message);
      router.push(`/plans/${r.id}`);
    });
  }

  return (
    <form
      className="mt-8 space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <fieldset>
        <legend className="text-sm font-medium">What kind of plan?</legend>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {PLAN_KINDS.map(({ id, label, icon: Icon }) => (
            <label
              key={id}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-xs transition-colors has-focus-visible:ring-2 has-focus-visible:ring-violet",
                kind === id ? "border-violet/60 bg-violet/15" : "border-ink/10 hover:border-ink/25",
              )}
            >
              <input type="radio" name="kind" value={id} checked={kind === id} onChange={() => setKind(id)} className="sr-only" />
              <Icon className="size-6" aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="title"
          label="Title"
          placeholder={planKind(kind).prompt}
          value={form.title}
          onChange={set("title")}
          maxLength={80}
          required
          className="sm:col-span-2"
        />
        <label className="space-y-2 text-sm sm:col-span-2">
          <span className="font-medium">The vibe</span>
          <Textarea
            value={form.pitch}
            onChange={set("pitch")}
            maxLength={600}
            rows={3}
            placeholder="What's the plan, who'd love it, what to bring. e.g. 'Leaving 6am, coffee stop at Kiama, back by dinner. I've got the playlist.'"
            className="rounded-xl text-base"
          />
        </label>
        <TextField
          name="area"
          label="Broad area"
          placeholder="e.g. Inner West, Blue Mountains, Online"
          hint="Never an address. Share the exact spot in the crew chat."
          value={form.area}
          onChange={set("area")}
          maxLength={60}
          required
          className="sm:col-span-2"
        />
        <TextField name="date" label="Date" type="date" value={form.date} onChange={set("date")} required />
        <TextField name="time" label="Time" type="time" value={form.time} onChange={set("time")} required />
      </div>

      <div>
        <p className="text-sm font-medium" id="crew-label">
          Crew size <span className="font-normal text-muted-foreground">(including you)</span>
        </p>
        <div className="mt-3 flex items-center gap-3" role="group" aria-labelledby="crew-label">
          <Button type="button" variant="outline" size="icon" onClick={() => setCrew((c) => Math.max(2, c - 1))} aria-label="Fewer people">
            <Minus aria-hidden="true" />
          </Button>
          <output className="w-10 text-center font-heading text-2xl font-semibold" aria-live="polite">
            {crew}
          </output>
          <Button type="button" variant="outline" size="icon" onClick={() => setCrew((c) => Math.min(20, c + 1))} aria-label="More people">
            <Plus aria-hidden="true" />
          </Button>
          <span className="text-sm text-muted-foreground">{crew - 1} spot{crew === 2 ? "" : "s"} for others</span>
        </div>
      </div>

      <div>
        <p className="text-sm font-medium">
          Vibe tags <span className="font-normal text-muted-foreground">(up to 5)</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[...new Set([...SUGGESTED_TAGS, ...tags])].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => toggleTag(t)}
              aria-pressed={tags.includes(t)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors",
                tags.includes(t) ? "border-violet/60 bg-violet/15" : "border-ink/10 text-muted-foreground hover:text-foreground",
              )}
            >
              {t}
              {tags.includes(t) && <X className="size-3" aria-hidden="true" />}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <label htmlFor="tag-draft" className="sr-only">
            Add your own tag
          </label>
          <input
            id="tag-draft"
            value={tagDraft}
            onChange={(e) => setTagDraft(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                toggleTag(tagDraft);
                setTagDraft("");
              }
            }}
            maxLength={24}
            placeholder="Add your own tag"
            className="h-9 flex-1 rounded-xl border border-ink/10 bg-transparent px-3 text-sm"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              toggleTag(tagDraft);
              setTagDraft("");
            }}
            disabled={!tagDraft.trim() || tags.length >= 5}
          >
            Add
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.push("/plans")}>
          Cancel
        </Button>
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          Post plan
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Meet in public places for first meetups. You can cancel any time and your crew will be notified.
      </p>
    </form>
  );
}
