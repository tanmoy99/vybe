import { z } from "zod";

/** Look-alike avatar: a small recipe stored on the profile and drawn as SVG on the device. */

export const SKIN_TONES = ["#FDE7D6", "#F6D3B3", "#EDB98A", "#D99E73", "#C08457", "#A0663E", "#7A4A2A", "#58341E"];
export const HAIR_COLORS = ["#1F1A17", "#3B2A20", "#6B4226", "#A0673A", "#D6A45E", "#E8D3A2", "#B5473A", "#8A8F98", "#7C5CF0", "#E879B5"];
export const TOP_COLORS = ["#7C5CF0", "#4562E0", "#D2508F", "#2E9E8F", "#E8A33D", "#3A3A44", "#F2F2F5", "#C0392B"];
export const BACKGROUNDS = ["#EDE7FF", "#DDE6FF", "#FFE1EF", "#DDF5EE", "#FFF0D6", "#E9E9EE", "#2A2440", "#1E2A44"];

export const HAIR_STYLES = ["short", "side", "buzz", "curly", "afro", "wavy", "long", "bob", "bun", "ponytail", "none"] as const;
export const EYES = ["round", "smile", "sleepy"] as const;
export const BROWS = ["soft", "bold", "arched"] as const;
export const MOUTHS = ["smile", "grin", "calm"] as const;
export const FACIAL_HAIR = ["none", "stubble", "moustache", "goatee", "beard"] as const;
export const GLASSES = ["none", "round", "square", "sun"] as const;
export const HEADWEAR = ["none", "cap", "beanie", "hijab", "turban"] as const;
export const EXTRAS = ["none", "bindi", "earrings", "freckles"] as const;

const index = (n: number) => z.number().int().min(0).max(n - 1);

export const avatarSchema = z.object({
  skin: index(SKIN_TONES.length),
  hair: z.enum(HAIR_STYLES),
  hairColor: index(HAIR_COLORS.length),
  eyes: z.enum(EYES),
  brows: z.enum(BROWS),
  mouth: z.enum(MOUTHS),
  facialHair: z.enum(FACIAL_HAIR),
  glasses: z.enum(GLASSES),
  headwear: z.enum(HEADWEAR),
  headwearColor: index(TOP_COLORS.length),
  extra: z.enum(EXTRAS),
  top: index(TOP_COLORS.length),
  bg: index(BACKGROUNDS.length),
});

export type Avatar = z.infer<typeof avatarSchema>;

export const DEFAULT_AVATAR: Avatar = {
  skin: 3,
  hair: "short",
  hairColor: 1,
  eyes: "round",
  brows: "soft",
  mouth: "smile",
  facialHair: "none",
  glasses: "none",
  headwear: "none",
  headwearColor: 1,
  extra: "none",
  top: 0,
  bg: 0,
};

/** Read a stored recipe safely: anything unknown falls back to the default for that part. */
export function parseAvatar(raw: unknown): Avatar | null {
  if (!raw || typeof raw !== "object") return null;
  const out = { ...DEFAULT_AVATAR };
  const shape = avatarSchema.shape;
  for (const key of Object.keys(shape) as (keyof Avatar)[]) {
    const parsed = shape[key].safeParse((raw as Record<string, unknown>)[key]);
    if (parsed.success) (out as Record<string, unknown>)[key] = parsed.data;
  }
  return out;
}

export function randomAvatar(): Avatar {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
  const n = (len: number) => Math.floor(Math.random() * len);
  return {
    skin: n(SKIN_TONES.length),
    hair: pick(HAIR_STYLES.filter((h) => h !== "none")),
    hairColor: n(6),
    eyes: pick(EYES),
    brows: pick(BROWS),
    mouth: pick(MOUTHS),
    facialHair: Math.random() < 0.7 ? "none" : pick(FACIAL_HAIR),
    glasses: Math.random() < 0.7 ? "none" : pick(GLASSES),
    headwear: "none",
    headwearColor: n(TOP_COLORS.length),
    extra: "none",
    top: n(TOP_COLORS.length),
    bg: n(6),
  };
}
