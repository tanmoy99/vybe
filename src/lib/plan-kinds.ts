import { Car, Clapperboard, Coffee, Gamepad2, Mountain, PartyPopper, Sparkles, Trophy, UtensilsCrossed, type LucideIcon } from "lucide-react";

export const PLAN_KINDS = [
  { id: "road_trip", label: "Road trip", icon: Car, prompt: "Coastal drive, day trip, sunrise run…" },
  { id: "hike", label: "Hike", icon: Mountain, prompt: "Blue Mountains, coastal walk, waterfall hunt…" },
  { id: "gaming", label: "Gaming", icon: Gamepad2, prompt: "Valorant squad, co-op night, board games…" },
  { id: "food", label: "Food", icon: UtensilsCrossed, prompt: "Ramen crawl, spice challenge, new cuisine…" },
  { id: "cinema", label: "Cinema", icon: Clapperboard, prompt: "Premiere night, K-thriller, anime screening…" },
  { id: "night_out", label: "Night out", icon: PartyPopper, prompt: "Karaoke, live music, rooftop…" },
  { id: "sport", label: "Sport", icon: Trophy, prompt: "Futsal, cricket in the park, climbing…" },
  { id: "chill", label: "Chill", icon: Coffee, prompt: "Picnic, coffee walk, beach day…" },
  { id: "other", label: "Something else", icon: Sparkles, prompt: "Surprise us." },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon; prompt: string }[];

export type PlanKind = (typeof PLAN_KINDS)[number]["id"];
export const PLAN_KIND_IDS = PLAN_KINDS.map((k) => k.id) as [PlanKind, ...PlanKind[]];

export function planKind(id: string) {
  return PLAN_KINDS.find((k) => k.id === id) ?? PLAN_KINDS[PLAN_KINDS.length - 1];
}

/** Quick vibe tags offered in the composer (members can also type their own). */
export const SUGGESTED_TAGS = ["beginner friendly", "chill pace", "early start", "late night", "bring snacks", "split costs", "first timers welcome"];
