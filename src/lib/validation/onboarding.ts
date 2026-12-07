import { z } from "zod";
import type { Enums } from "@/lib/supabase/database.types";

const RESERVED = /^(admin|vybe|moderator|mod|support|official|staff|system)/i;

export const nicknameSchema = z
  .string()
  .trim()
  .min(3, "Use at least 3 characters.")
  .max(24, "Use 24 characters or fewer.")
  .regex(/^[A-Za-z][A-Za-z0-9_]*$/, "Start with a letter; use letters, numbers and underscores only.")
  .refine((v) => !RESERVED.test(v), "That nickname is reserved.");

export const GENDERS = ["woman", "man", "non_binary", "other"] as const satisfies readonly Enums<"gender">[];
export const INTENTS = ["dating", "friendship", "both", "communities"] as const satisfies readonly Enums<"connection_intent">[];
export const PROFICIENCIES = ["native", "fluent", "conversational", "learning"] as const satisfies readonly Enums<"language_proficiency">[];

export const identitySchema = z
  .object({
    nickname: nicknameSchema,
    gender: z.enum(GENDERS, "Choose the option that fits you best."),
    genderSelfDescription: z.string().trim().max(40, "Use 40 characters or fewer.").optional(),
    languages: z
      .array(z.string().regex(/^[a-z]{2,3}$/))
      .min(1, "Pick at least one language you speak.")
      .max(12, "You can add up to 12 languages.")
      .transform((l) => [...new Set(l)]),
  })
  .transform((v) => ({
    ...v,
    genderSelfDescription: v.gender === "other" && v.genderSelfDescription ? v.genderSelfDescription : null,
  }));

export const intentionsSchema = z
  .object({
    intent: z.enum(INTENTS, "Choose what you're here for."),
    datingGenders: z.array(z.enum(GENDERS)).max(GENDERS.length).default([]),
    ageMin: z.coerce.number().int().min(18, "Minimum age is 18.").max(99),
    ageMax: z.coerce.number().int().min(18).max(99),
  })
  .refine((v) => v.ageMin <= v.ageMax, { message: "Minimum age must be below maximum.", path: ["ageMax"] })
  .refine((v) => (v.intent === "dating" || v.intent === "both" ? v.datingGenders.length > 0 : true), {
    message: "Choose who you'd like to date.",
    path: ["datingGenders"],
  })
  .transform((v) => ({
    ...v,
    datingGenders: v.intent === "dating" || v.intent === "both" ? [...new Set(v.datingGenders)] : [],
  }));

/** The last step: quick-pick interests plus the two "this or that" questions onboarding needs. */
export const vibeSchema = z.object({
  interests: z.array(z.coerce.number().int().positive()).min(5, "Pick at least 5 things you're into.").max(40),
  socialEnergy: z.enum(["introvert", "ambivert", "extrovert"], "Pick one."),
  conversationDepth: z.enum(["deep", "light", "both"], "Pick one."),
});

export const ONBOARDING_STEPS = [
  { slug: "identity", title: "You" },
  { slug: "intentions", title: "What you're here for" },
  { slug: "vibe", title: "Your vibes" },
] as const;

export type OnboardingSlug = (typeof ONBOARDING_STEPS)[number]["slug"];
