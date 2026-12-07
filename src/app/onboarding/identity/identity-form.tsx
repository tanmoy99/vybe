"use client";

import { useActionState, useState } from "react";
import { Check, Dices, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvatarOrb } from "@/components/vybe/avatar-orb";
import { FieldError, FormAlert, SubmitButton, TextField, type FormState } from "@/components/vybe/form";
import { COMMON_LANGUAGE_CODES } from "@/lib/quick-picks";
import { cn } from "@/lib/utils";
import { saveIdentityAction } from "../actions";

const FIRST = ["Midnight", "Coastal", "Neon", "Velvet", "Lunar", "Monsoon", "Saffron", "Echo", "Drift", "Static", "Indigo", "Sunrise", "Chai", "Cosmic", "Golden"];
const SECOND = ["Nomad", "Drifter", "Dreamer", "Wanderer", "Signal", "Comet", "Reel", "Rider", "Tide", "Muse", "Orbit", "Spark", "Pixel", "Voyager"];

function suggestNickname() {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  return `${pick(FIRST)}${pick(SECOND)}${Math.random() < 0.4 ? Math.floor(Math.random() * 90 + 10) : ""}`;
}

const GENDERS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non_binary", label: "Non-binary" },
  { value: "other", label: "Other" },
];

type Language = { code: string; name: string; native_name: string | null };

export function IdentityForm({
  languages,
  defaults,
}: {
  languages: Language[];
  defaults: { nickname: string | null; gender: string | null; genderSelfDescription: string | null; languages: string[] };
}) {
  const [state, action] = useActionState<FormState, FormData>(saveIdentityAction, {});
  const [nickname, setNickname] = useState(defaults.nickname ?? "");
  const [gender, setGender] = useState(defaults.gender);
  const [langs, setLangs] = useState<string[]>(defaults.languages);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const errors = state.fieldErrors ?? {};

  const byCode = new Map(languages.map((l) => [l.code, l]));
  const common = COMMON_LANGUAGE_CODES.filter((c) => byCode.has(c));
  const extraChosen = langs.filter((c) => !common.includes(c));
  const searchResults = languages.filter(
    (l) =>
      !common.includes(l.code) &&
      !langs.includes(l.code) &&
      query.trim().length > 0 &&
      (l.name.toLowerCase().includes(query.trim().toLowerCase()) || l.native_name?.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const toggleLang = (code: string) =>
    setLangs((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : prev.length >= 12 ? prev : [...prev, code]));

  const chip = (on: boolean) =>
    cn(
      "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm transition-all active:scale-95",
      on ? "border-violet bg-violet/20 text-foreground" : "border-white/10 bg-white/[0.03] text-muted-foreground hover:border-white/25 hover:text-foreground",
    );

  return (
    <form action={action} className="space-y-10" noValidate>
      <FormAlert state={state} />

      <div className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4" aria-hidden="true">
          <AvatarOrb hue="violet" className="size-14 shrink-0" />
          <div className="min-w-0">
            <p className="truncate font-heading text-xl font-semibold">{nickname || "YourNickname"}</p>
            <p className="text-sm text-muted-foreground">This is how you&apos;ll show up on VYBE</p>
          </div>
        </div>
        <div className="flex items-end gap-2">
          <TextField
            name="nickname"
            label="Nickname"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={24}
            required
            value={nickname}
            onChange={(e) => setNickname(e.currentTarget.value)}
            placeholder="e.g. MidnightNomad"
            errors={errors.nickname}
            className="flex-1"
          />
          <Button type="button" variant="outline" size="icon" className="mb-0.5 size-11 shrink-0" onClick={() => setNickname(suggestNickname())} aria-label="Suggest a random nickname">
            <Dices aria-hidden="true" />
          </Button>
        </div>
        {!nickname && (
          <button type="button" onClick={() => setNickname(suggestNickname())} className="text-sm text-violet hover:underline">
            Stuck? Roll a random one 🎲
          </button>
        )}
      </div>

      <fieldset>
        <legend className="font-heading text-base font-semibold">I am a…</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <label key={g.value} className={cn(chip(gender === g.value), "cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-violet")}>
              <input type="radio" name="gender" value={g.value} checked={gender === g.value} onChange={() => setGender(g.value)} className="sr-only" />
              {gender === g.value && <Check className="size-4" aria-hidden="true" />}
              {g.label}
            </label>
          ))}
        </div>
        <FieldError id="gender-error" errors={errors.gender} />
        {gender === "other" && (
          <TextField
            name="genderSelfDescription"
            label="How do you describe it? (optional)"
            maxLength={40}
            defaultValue={defaults.genderSelfDescription ?? ""}
            errors={errors.genderSelfDescription}
            className="mt-4"
          />
        )}
      </fieldset>

      <fieldset>
        <legend className="font-heading text-base font-semibold">I speak…</legend>
        <p className="mt-1 text-sm text-muted-foreground">Tap all that apply. We&apos;ll help you find people who share them.</p>
        {langs.map((c) => (
          <input key={c} type="hidden" name="languages" value={c} />
        ))}
        <div className="mt-3 flex flex-wrap gap-2">
          {[...common, ...extraChosen].map((code) => {
            const on = langs.includes(code);
            const l = byCode.get(code);
            return (
              <button key={code} type="button" aria-pressed={on} onClick={() => toggleLang(code)} className={chip(on)}>
                {on && <Check className="size-4" aria-hidden="true" />}
                {l?.name ?? code}
              </button>
            );
          })}
          <button type="button" onClick={() => setShowAll((v) => !v)} className={chip(false)} aria-expanded={showAll}>
            <Plus className="size-4" aria-hidden="true" /> Other
          </button>
        </div>
        {showAll && (
          <div className="mt-3">
            <label htmlFor="lang-search" className="sr-only">
              Search languages
            </label>
            <Input id="lang-search" type="search" placeholder="Search, e.g. Tagalog, Farsi, 日本語" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
            <div className="mt-2 flex flex-wrap gap-2">
              {searchResults.slice(0, 12).map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    toggleLang(l.code);
                    setQuery("");
                  }}
                  className={chip(false)}
                >
                  <Plus className="size-4" aria-hidden="true" /> {l.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <FieldError id="languages-error" errors={errors.languages} />
      </fieldset>

      <SubmitButton size="lg">
        Next →
      </SubmitButton>
    </form>
  );
}
