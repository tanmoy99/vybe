"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, SubmitButton, type FormState } from "@/components/vybe/form";
import { cn } from "@/lib/utils";
import { saveVibeAction } from "../actions";

export type PickGroup = { title: string; picks: { id: number; emoji: string; label: string }[] };

const MIN = 5;

const THIS_OR_THAT = [
  {
    name: "socialEnergy",
    question: "Friday night, you're…",
    options: [
      { value: "introvert", emoji: "🛋️", label: "Cosy night in" },
      { value: "ambivert", emoji: "🎲", label: "Depends on the mood" },
      { value: "extrovert", emoji: "🎉", label: "Out with people" },
    ],
  },
  {
    name: "conversationDepth",
    question: "Best conversations are…",
    options: [
      { value: "deep", emoji: "🌌", label: "Deep, 2am talks" },
      { value: "both", emoji: "🔀", label: "A bit of both" },
      { value: "light", emoji: "😂", label: "Banter & memes" },
    ],
  },
] as const;

export function VibeForm({
  groups,
  defaults,
}: {
  groups: PickGroup[];
  defaults: { picked: number[]; socialEnergy: string | null; conversationDepth: string | null };
}) {
  const [state, action] = useActionState<FormState, FormData>(saveVibeAction, {});
  const [picked, setPicked] = useState<number[]>(defaults.picked);
  const [answers, setAnswers] = useState<Record<string, string | null>>({
    socialEnergy: defaults.socialEnergy,
    conversationDepth: defaults.conversationDepth,
  });
  const errors = state.fieldErrors ?? {};
  const count = picked.length;
  const left = Math.max(0, MIN - count);

  const toggle = (id: number) => setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 40 ? prev : [...prev, id]));

  return (
    <form action={action} className="space-y-10" noValidate>
      <FormAlert state={state} />
      {picked.map((id) => (
        <input key={id} type="hidden" name="interests" value={id} />
      ))}

      {/* Sticky counter so progress is visible while scrolling the grid. */}
      <div className="sticky top-2 z-10 rounded-2xl border border-white/10 bg-background/85 px-4 py-3 backdrop-blur-md" aria-live="polite">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{left > 0 ? `${count} picked · ${left} more to go` : `${count} picked · nice taste ✨`}</span>
          <span className="text-muted-foreground">{left > 0 ? "" : "Add more if you like"}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={cn("h-full rounded-full transition-all duration-300", left > 0 ? "bg-violet" : "bg-gradient-to-r from-violet to-blush")}
            style={{ width: `${Math.min(100, (count / MIN) * 100)}%` }}
          />
        </div>
      </div>

      <div className="space-y-6">
        {groups.map((g) => (
          <fieldset key={g.title}>
            <legend className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{g.title}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {g.picks.map((p) => {
                const on = picked.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(p.id)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-all duration-150 active:scale-95",
                      on
                        ? "scale-105 border-violet bg-violet/25 text-foreground shadow-[0_0_20px_-6px_var(--vybe-violet)]"
                        : "border-white/10 bg-white/[0.03] text-muted-foreground hover:border-white/25 hover:text-foreground",
                    )}
                  >
                    <span aria-hidden="true" className="text-lg leading-none">
                      {p.emoji}
                    </span>
                    {p.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        <FieldError id="interests-error" errors={errors.interests} />
        <p className="text-sm text-muted-foreground">You can add way more detail later in My VYBE.</p>
      </div>

      <div className="space-y-6">
        <h2 className="font-heading text-xl font-semibold">Quick vibe check ⚡</h2>
        {THIS_OR_THAT.map((q) => (
          <fieldset key={q.name}>
            <legend className="font-medium">{q.question}</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {q.options.map((o) => {
                const on = answers[q.name] === o.value;
                return (
                  <label
                    key={o.value}
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border p-3 text-center text-xs transition-all active:scale-95 has-focus-visible:ring-2 has-focus-visible:ring-violet sm:text-sm",
                      on ? "border-violet bg-violet/15" : "border-white/10 bg-white/[0.03] text-muted-foreground hover:border-white/25",
                    )}
                  >
                    <input
                      type="radio"
                      name={q.name}
                      value={o.value}
                      checked={on}
                      onChange={() => setAnswers((a) => ({ ...a, [q.name]: o.value }))}
                      className="sr-only"
                    />
                    <span className="text-2xl" aria-hidden="true">
                      {o.emoji}
                    </span>
                    {o.label}
                  </label>
                );
              })}
            </div>
            <FieldError id={`${q.name}-error`} errors={errors[q.name]} />
          </fieldset>
        ))}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Button asChild variant="ghost" size="lg">
          <Link href="/onboarding/intentions">Back</Link>
        </Button>
        <SubmitButton size="lg" className="sm:flex-1">
          {left > 0 ? `Pick ${left} more` : "Let's go 🚀"}
        </SubmitButton>
      </div>
    </form>
  );
}
