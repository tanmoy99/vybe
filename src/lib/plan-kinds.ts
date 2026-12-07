import { Car, Clapperboard, Coffee, Gamepad2, Mountain, PartyPopper, Sparkles, Trophy, UtensilsCrossed, type LucideIcon } from "lucide-react";

export const PLAN_KINDS = [
  { id: "road_trip", emoji: "🚗", gradient: "from-orange-500/40 via-pink-500/30 to-violet/40", label: "Road trip", icon: Car, prompt: "Coastal drive, day trip, sunrise run…" },
  { id: "hike", emoji: "🥾", gradient: "from-emerald-500/40 via-teal-500/30 to-indigo/40", label: "Hike", icon: Mountain, prompt: "Blue Mountains, coastal walk, waterfall hunt…" },
  { id: "gaming", emoji: "🎮", gradient: "from-indigo/50 via-violet/40 to-fuchsia-500/30", label: "Gaming", icon: Gamepad2, prompt: "Valorant squad, co-op night, board games…" },
  { id: "food", emoji: "🍜", gradient: "from-amber-500/40 via-orange-500/30 to-blush/40", label: "Food", icon: UtensilsCrossed, prompt: "Ramen crawl, spice challenge, new cuisine…" },
  { id: "cinema", emoji: "🍿", gradient: "from-rose-500/40 via-violet/30 to-indigo/50", label: "Cinema", icon: Clapperboard, prompt: "Premiere night, K-thriller, anime screening…" },
  { id: "night_out", emoji: "🎉", gradient: "from-fuchsia-500/40 via-violet/40 to-indigo/40", label: "Night out", icon: PartyPopper, prompt: "Karaoke, live music, rooftop…" },
  { id: "sport", emoji: "🏏", gradient: "from-lime-500/30 via-emerald-500/30 to-teal-500/40", label: "Sport", icon: Trophy, prompt: "Futsal, cricket in the park, climbing…" },
  { id: "chill", emoji: "☕", gradient: "from-sky-500/30 via-indigo/30 to-violet/40", label: "Chill", icon: Coffee, prompt: "Picnic, coffee walk, beach day…" },
  { id: "other", emoji: "✨", gradient: "from-violet/40 via-blush/30 to-indigo/40", label: "Something else", icon: Sparkles, prompt: "Surprise us." },
] as const satisfies readonly { id: string; emoji: string; gradient: string; label: string; icon: LucideIcon; prompt: string }[];

export type PlanKind = (typeof PLAN_KINDS)[number]["id"];
export const PLAN_KIND_IDS = PLAN_KINDS.map((k) => k.id) as [PlanKind, ...PlanKind[]];

export function planKind(id: string) {
  return PLAN_KINDS.find((k) => k.id === id) ?? PLAN_KINDS[PLAN_KINDS.length - 1];
}

/** Quick vibe tags offered in the composer (members can also type their own). */
export const SUGGESTED_TAGS = ["beginner friendly", "chill pace", "early start", "late night", "bring snacks", "split costs", "first timers welcome"];
