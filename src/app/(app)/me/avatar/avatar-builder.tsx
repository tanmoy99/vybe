"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, LoaderCircle, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarFigure } from "@/components/vybe/avatar-figure";
import {
  BACKGROUNDS,
  BROWS,
  EXTRAS,
  EYES,
  FACIAL_HAIR,
  GLASSES,
  HAIR_COLORS,
  HAIR_STYLES,
  HEADWEAR,
  MOUTHS,
  randomAvatar,
  SKIN_TONES,
  TOP_COLORS,
  type Avatar,
} from "@/lib/avatar";
import { cn } from "@/lib/utils";
import { saveAvatarAction } from "../look-actions";

const LABELS: Record<string, string> = {
  short: "Short",
  side: "Side part",
  buzz: "Buzz",
  curly: "Curly",
  afro: "Afro",
  wavy: "Wavy",
  long: "Long",
  bob: "Bob",
  bun: "Bun",
  ponytail: "Ponytail",
  none: "None",
  round: "Round",
  smile: "Smiley",
  sleepy: "Relaxed",
  soft: "Soft",
  bold: "Bold",
  arched: "Arched",
  grin: "Big smile",
  calm: "Calm",
  stubble: "Stubble",
  moustache: "Moustache",
  goatee: "Goatee",
  beard: "Beard",
  square: "Square",
  sun: "Sunnies",
  cap: "Cap",
  beanie: "Beanie",
  hijab: "Hijab",
  turban: "Turban",
  bindi: "Bindi",
  earrings: "Earrings",
  freckles: "Freckles",
};

const TABS = ["Skin", "Hair", "Face", "Extras", "Colours"] as const;
type Tab = (typeof TABS)[number];

function Swatches({ label, colors, value, onChange }: { label: string; colors: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-3">
        {colors.map((c, i) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(i)}
            aria-label={`${label} ${i + 1}`}
            aria-pressed={value === i}
            className={cn(
              "flex size-11 items-center justify-center rounded-full border border-ink/10 transition-transform active:scale-90",
              value === i && "ring-2 ring-violet ring-offset-2 ring-offset-background",
            )}
            style={{ backgroundColor: c }}
          >
            {value === i && <Check className="size-4 text-white mix-blend-difference" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** A row of options, each previewed on the member's own avatar. */
function Options<K extends keyof Avatar>({
  label,
  part,
  options,
  avatar,
  onChange,
}: {
  label: string;
  part: K;
  options: readonly Avatar[K][];
  avatar: Avatar;
  onChange: (v: Avatar[K]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-muted-foreground">{label}</legend>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {options.map((o) => {
          const on = avatar[part] === o;
          return (
            <button
              key={String(o)}
              type="button"
              onClick={() => onChange(o)}
              aria-pressed={on}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl border p-1.5 pb-2 text-[11px] transition-all active:scale-95",
                on ? "border-violet bg-violet/10 text-foreground" : "border-ink/8 bg-card text-muted-foreground hover:border-ink/20",
              )}
            >
              <AvatarFigure avatar={{ ...avatar, [part]: o }} className="size-14" />
              {LABELS[String(o)] ?? String(o)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function AvatarBuilder({ initial, hasPhoto }: { initial: Avatar; hasPhoto: boolean }) {
  const router = useRouter();
  const [avatar, setAvatar] = useState(initial);
  const [tab, setTab] = useState<Tab>("Skin");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof Avatar>(k: K) => (v: Avatar[K]) => setAvatar((a) => ({ ...a, [k]: v }));

  function save() {
    start(async () => {
      const res = await saveAvatarAction(avatar);
      setMessage(res.message);
      if (res.ok) router.push("/me");
    });
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-14 z-20 -mx-4 bg-background/85 px-4 pt-2 pb-4 backdrop-blur-xl md:top-0">
        <div className="flex items-center gap-5">
          <AvatarFigure avatar={avatar} className="size-28 shrink-0 drop-shadow-sm sm:size-36" />
          <div className="space-y-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAvatar(randomAvatar())}>
              <Shuffle aria-hidden="true" /> Shuffle
            </Button>
            <p className="max-w-56 text-sm text-muted-foreground">
              {hasPhoto ? "Shown to anyone who can't see your photos." : "This is your picture until you add a photo."}
            </p>
          </div>
        </div>

        <div role="tablist" aria-label="Avatar parts" className="mt-4 flex gap-1 overflow-x-auto rounded-xl bg-ink/[0.06] p-1">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "min-h-9 flex-1 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-all",
                tab === t ? "bg-background text-foreground shadow-sm dark:bg-ink/15" : "text-muted-foreground",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" aria-label={tab} className="space-y-7">
        {tab === "Skin" && <Swatches label="Skin tone" colors={SKIN_TONES} value={avatar.skin} onChange={set("skin")} />}
        {tab === "Hair" && (
          <>
            <Options label="Style" part="hair" options={HAIR_STYLES} avatar={avatar} onChange={set("hair")} />
            <Swatches label="Colour" colors={HAIR_COLORS} value={avatar.hairColor} onChange={set("hairColor")} />
            <Options label="Facial hair" part="facialHair" options={FACIAL_HAIR} avatar={avatar} onChange={set("facialHair")} />
          </>
        )}
        {tab === "Face" && (
          <>
            <Options label="Eyes" part="eyes" options={EYES} avatar={avatar} onChange={set("eyes")} />
            <Options label="Eyebrows" part="brows" options={BROWS} avatar={avatar} onChange={set("brows")} />
            <Options label="Mouth" part="mouth" options={MOUTHS} avatar={avatar} onChange={set("mouth")} />
          </>
        )}
        {tab === "Extras" && (
          <>
            <Options label="Glasses" part="glasses" options={GLASSES} avatar={avatar} onChange={set("glasses")} />
            <Options label="Headwear" part="headwear" options={HEADWEAR} avatar={avatar} onChange={set("headwear")} />
            {avatar.headwear !== "none" && (
              <Swatches label="Headwear colour" colors={TOP_COLORS} value={avatar.headwearColor} onChange={set("headwearColor")} />
            )}
            <Options label="Little details" part="extra" options={EXTRAS} avatar={avatar} onChange={set("extra")} />
          </>
        )}
        {tab === "Colours" && (
          <>
            <Swatches label="Top" colors={TOP_COLORS} value={avatar.top} onChange={set("top")} />
            <Swatches label="Background" colors={BACKGROUNDS} value={avatar.bg} onChange={set("bg")} />
          </>
        )}
      </div>

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex gap-3 bg-background/85 px-4 py-3 backdrop-blur-xl md:bottom-0">
        <Button asChild variant="outline" size="lg" className="bg-background">
          <Link href="/me">Cancel</Link>
        </Button>
        <Button type="button" size="lg" className="flex-1 shadow-lg" onClick={save} disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />} Save avatar
        </Button>
      </div>
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </div>
  );
}
