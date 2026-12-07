"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FormAlert, SubmitButton, type FormState } from "@/components/vybe/form";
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

const AGES = Array.from({ length: 99 - 18 + 1 }, (_, i) => 18 + i);

function AgePicker({ label, name, value, onChange }: { label: string; name: string; value: number; onChange: (v: number) => void }) {
  const id = `field-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
        className="h-11 w-full rounded-xl border border-input bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {AGES.map((a) => (
          <option key={a} value={a} className="bg-background">
            {a === 99 ? "99+" : a}
          </option>
        ))}
      </select>
    </div>
  );
}

export function IntentionsForm({
  defaults,
}: {
  defaults: { intent: string | null; datingGenders: string[]; ageMin: number; ageMax: number };
}) {
  const [state, action] = useActionState<FormState, FormData>(saveIntentionsAction, {});
  const [intent, setIntent] = useState(defaults.intent);
  const [who, setWho] = useState<string[]>(defaults.datingGenders);
  const [ages, setAges] = useState({ min: defaults.ageMin, max: defaults.ageMax });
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
                  on ? "border-violet bg-violet/15" : "border-ink/10 bg-ink/[0.03] hover:border-ink/25",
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
                    on ? "border-violet bg-violet/20" : "border-ink/10 bg-ink/[0.03] text-muted-foreground hover:text-foreground",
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
      <details className="group rounded-2xl border border-ink/10 bg-ink/[0.03] px-4 py-3" open={ageError || undefined} hidden={intent === "communities"}>
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm">
          <span>
            Meeting people aged <strong>{ages.min}–{ages.max === 99 ? "99+" : ages.max}</strong>
          </span>
          <span className="flex items-center gap-1 text-violet">
            Change <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </span>
        </summary>
        {/* Pickers, not number boxes: on phones they open the native wheel, and an impossible range can't be chosen. */}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <AgePicker label="From" name="ageMin" value={ages.min} onChange={(min) => setAges((a) => ({ min, max: Math.max(min, a.max) }))} />
          <AgePicker label="To" name="ageMax" value={ages.max} onChange={(max) => setAges((a) => ({ max, min: Math.min(max, a.min) }))} />
        </div>
        <FieldError id="age-error" errors={[...(errors.ageMin ?? []), ...(errors.ageMax ?? [])]} />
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
