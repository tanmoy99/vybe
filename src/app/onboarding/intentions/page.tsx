import type { Metadata } from "next";
import { Suspense } from "react";
import { ageInYears } from "@/lib/age";
import { createClient } from "@/lib/supabase/server";
import { guardStep, StepFrame, StepSkeleton } from "../step-frame";
import { IntentionsForm } from "./intentions-form";

export const metadata: Metadata = { title: "What you're here for" };

export default function IntentionsStep() {
  return (
    <StepFrame emoji="✨" title="What brings you here?" intro="Pick one. You'll only meet people looking for the same thing, and you can change it any time.">
      <Suspense fallback={<StepSkeleton />}>
        <IntentionsLoader />
      </Suspense>
    </StepFrame>
  );
}

async function IntentionsLoader() {
  const profile = await guardStep("intentions");
  const supabase = await createClient();
  const [{ data: prefs }, { data: me }] = await Promise.all([
    supabase.from("profile_preferences").select("intent, dating_genders, age_min, age_max").eq("user_id", profile.id).single(),
    supabase.from("profiles").select("date_of_birth").eq("id", profile.id).single(),
  ]);
  // Untouched defaults (18–99) become a sensible range around the member's own age.
  const age = me?.date_of_birth ? ageInYears(me.date_of_birth) : null;
  const untouched = (prefs?.age_min ?? 18) === 18 && (prefs?.age_max ?? 99) === 99;
  const ageMin = untouched && age ? Math.max(18, age - 5) : (prefs?.age_min ?? 18);
  const ageMax = untouched && age ? Math.min(99, age + 7) : (prefs?.age_max ?? 99);
  return (
    <IntentionsForm
      defaults={{
        intent: prefs?.intent ?? null,
        datingGenders: prefs?.dating_genders ?? [],
        ageMin,
        ageMax,
      }}
    />
  );
}
