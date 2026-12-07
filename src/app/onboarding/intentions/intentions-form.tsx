"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, SubmitButton, TextField, type FormState } from "@/components/vybe/form";
import { cn } from "@/lib/utils";
import { saveIntentionsAction } from "../actions";

const INTENTS = [
  { value: "friendship", emoji: "🤝", label: "New friends", description: "Plans, adventures and people to do stuff with." },
  { value: "both", emoji: "🌈", label: "Open to anything", description: "Friends first, and see where it goes." },
  { value: "dating", emoji: "💜", label: "Dating", description: "Meet someone special, at your own pace." },
  { value: "communities", emoji: "🏘️", label: "Just communities", description: "Join groups and chats, no one-on-one." },
];

const DATING_GENDERS = [
  { value: "woman", label: "Women" },
  { value: "man", label: "Men" },
  { value: "non_binary", label: "Non-binary people" },
  { value: "other", label: "Everyone else" },
];

export function IntentionsForm({
  defaults,
}: {
  defaults: { intent: string | null; datingGenders: string[]; ageMin: number; ageMax: number };
}) {
  const [state, action] = useActionState<FormState, FormData>(saveIntentionsAction, {});
  const [intent, setIntent] = useState(defaults.intent);
  const [who, setWho] = useState<string[]>(defaults.datingGenders);
  const [ages, setAges] = useState({ min: String(defaults.ageMin), max: String(defaults.ageMax) });
  const errors = state.fieldErrors ?? {};
  const dating = intent === "dating" || intent === "both";
  const ageError = Boolean(errors.ageMin?.length || errors.ageMax?.length);

  return (
    <form action={action} className="space-y-8" noValidate>
      <FormAlert state={state} />

      <fieldset>
        <legend className="sr-only">What brings you to VYBE?</legend>
        <div className="grid grid-cols-2 gap-3">
          {INTENTS.map((o) => {
            const on = intent === o.value;
            return (
              <label
                key={o.value}
                className={cn(
                  "relative flex cursor-pointer flex-col gap-1 rounded-2xl border p-4 transition-all active:scale-[0.98] has-focus-visible:ring-2 has-focus-visible:ring-violet",
                  on ? "border-violet bg-violet/15" : "border-white/10 bg-white/[0.03] hover:border-white/25",
                )}
              >
                <input type="radio" name="intent" value={o.value} checked={on} onChange={() => setIntent(o.value)} className="sr-only" />
                <span className="text-3xl" aria-hidden="true">
                  {o.emoji}
                </span>
                <span className="mt-1 font-heading font-semibold">{o.label}</span>
                <span className="text-xs text-muted-foreground sm:text-sm">{o.description}</span>
                {on && <Check className="absolute top-3 right-3 size-5 text-violet" aria-hidden="true" />}
              </label>
            );
          })}
        </div>
        <FieldError id="intent-error" errors={errors.intent} />
      </fieldset>

      {dating && (
        <fieldset className="motion-safe:animate-in motion-safe:fade-in">
          <legend className="font-heading text-base font-semibold">Interested in dating…</legend>
          <p className="mt-1 text-sm text-muted-foreground">Pick any. You&apos;ll only see people who&apos;re interested in you too.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DATING_GENDERS.map((g) => {
              const on = who.includes(g.value);
              return (
                <label
                  key={g.value}
                  className={cn(
                    "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm transition-all active:scale-95 has-focus-visible:ring-2 has-focus-visible:ring-violet",
                    on ? "border-violet bg-violet/20" : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground",
                  )}
                >
                  <input
                    type="checkbox"
                    name="datingGenders"
                    value={g.value}
                    checked={on}
                    onChange={(e) => {
                      const checked = e.currentTarget.checked;
                      setWho((prev) => (checked ? [...prev, g.value] : prev.filter((x) => x !== g.value)));
                    }}
                    className="sr-only"
                  />
                  {on && <Check className="size-4" aria-hidden="true" />}
                  {g.label}
                </label>
              );
            })}
          </div>
          <FieldError id="datingGenders-error" errors={errors.datingGenders} />
        </fieldset>
      )}

      {/* Sensible defaults; most people never need to open this. */}
      <details className="group rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3" open={ageError || undefined} hidden={intent === "communities"}>
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm">
          <span>
            Meeting people aged <strong>{ages.min || "18"}–{ages.max || "99"}</strong>
          </span>
          <span className="flex items-center gap-1 text-violet">
            Change <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </span>
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <TextField name="ageMin" label="From" type="number" inputMode="numeric" min={18} max={99} value={ages.min} onChange={(e) => setAges((a) => ({ ...a, min: e.currentTarget.value }))} errors={errors.ageMin} />
          <TextField name="ageMax" label="To" type="number" inputMode="numeric" min={18} max={99} value={ages.max} onChange={(e) => setAges((a) => ({ ...a, max: e.currentTarget.value }))} errors={errors.ageMax} />
        </div>
      </details>

      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Button asChild variant="ghost" size="lg">
          <Link href="/onboarding/identity">Back</Link>
        </Button>
        <SubmitButton size="lg" className="sm:flex-1">
          Next →
        </SubmitButton>
      </div>
    </form>
  );
}
