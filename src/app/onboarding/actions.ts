"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/vybe/form";
import { getMyProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { getQuickPickIds } from "@/lib/quick-picks-server";
import { identitySchema, intentionsSchema, vibeSchema } from "@/lib/validation/onboarding";

function fieldErrors(error: z.ZodError): FormState {
  return { fieldErrors: z.flattenError(error).fieldErrors as FormState["fieldErrors"] };
}

const SAVE_FAILED: FormState = { message: "We couldn't save that just now. Please try again." };

/** Records progress without letting a user skip ahead or move backwards. */
async function advanceStep(step: number) {
  const profile = await getMyProfile();
  if (profile.onboarding_step >= step) return;
  const supabase = await createClient();
  await supabase.from("profiles").update({ onboarding_step: step }).eq("id", profile.id);
}

export async function saveIdentityAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await getMyProfile();
  const parsed = identitySchema.safeParse({
    nickname: formData.get("nickname"),
    gender: formData.get("gender"),
    genderSelfDescription: formData.get("genderSelfDescription") || undefined,
    languages: formData.getAll("languages"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      nickname: parsed.data.nickname,
      gender: parsed.data.gender,
      gender_self_description: parsed.data.genderSelfDescription,
    })
    .eq("id", profile.id);

  if (error) {
    if (error.code === "23505") return { fieldErrors: { nickname: ["That nickname is taken. Try another."] } };
    if (error.code === "23514") return { fieldErrors: { nickname: ["That nickname isn't allowed."] } };
    return SAVE_FAILED;
  }
  // Level details can be refined later; a fluent default keeps this step to one tap per language.
  const { error: langError } = await supabase.rpc("set_my_languages", {
    langs: parsed.data.languages.map((code) => ({ code, proficiency: "fluent", prefers_chatting: true })),
    multilingual: true,
  });
  if (langError) {
    if (langError.code === "23503") return { fieldErrors: { languages: ["One of those languages isn't available."] } };
    return SAVE_FAILED;
  }
  await advanceStep(1);
  redirect("/onboarding/intentions");
}

export async function saveIntentionsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await getMyProfile();
  const parsed = intentionsSchema.safeParse({
    intent: formData.get("intent"),
    datingGenders: formData.getAll("datingGenders"),
    ageMin: formData.get("ageMin"),
    ageMax: formData.get("ageMax"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profile_preferences")
    .update({
      intent: parsed.data.intent,
      dating_genders: parsed.data.datingGenders,
      age_min: parsed.data.ageMin,
      age_max: parsed.data.ageMax,
    })
    .eq("user_id", profile.id);
  if (error) return SAVE_FAILED;

  await advanceStep(2);
  redirect("/onboarding/vibe");
}

export async function saveVibeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await getMyProfile();
  const parsed = vibeSchema.safeParse({
    interests: formData.getAll("interests"),
    socialEnergy: formData.get("socialEnergy"),
    conversationDepth: formData.get("conversationDepth"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const allowed = new Set((await getQuickPickIds()).values());
  const picked = [...new Set(parsed.data.interests)].filter((id) => allowed.has(id));
  if (picked.length < 5) return { fieldErrors: { interests: ["Pick at least 5 things you're into."] } };

  const supabase = await createClient();
  // Re-running this step (via Back) replaces earlier quick picks but keeps anything added elsewhere.
  const unpicked = [...allowed].filter((id) => !picked.includes(id));
  const { error: clearError } = await supabase.from("user_interests").delete().eq("user_id", profile.id).in("option_id", unpicked);
  const { error: interestError } = await supabase
    .from("user_interests")
    .upsert(picked.map((option_id) => ({ user_id: profile.id, option_id })), { onConflict: "user_id,option_id", ignoreDuplicates: true });
  if (clearError || interestError) return SAVE_FAILED;

  const { error } = await supabase
    .from("profile_preferences")
    .update({ social_energy: parsed.data.socialEnergy, conversation_depth: parsed.data.conversationDepth })
    .eq("user_id", profile.id);
  if (error) return SAVE_FAILED;

  await advanceStep(3);
  const { error: completeError } = await supabase.rpc("complete_onboarding");
  if (completeError) {
    const step = /IDENTITY|LANGUAGES/.test(completeError.message)
      ? "You"
      : /INTENT|DATING/.test(completeError.message)
        ? "What you're here for"
        : null;
    return {
      message: step ? `One earlier step still needs an answer. Please go back to "${step}".` : SAVE_FAILED.message,
    };
  }
  redirect("/plans?welcome=1");
}
