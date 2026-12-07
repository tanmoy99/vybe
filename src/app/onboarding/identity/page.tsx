import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { guardStep, StepFrame, StepSkeleton } from "../step-frame";
import { IdentityForm } from "./identity-form";

export const metadata: Metadata = { title: "Let's get you set up" };

export default function IdentityStep() {
  return (
    <StepFrame emoji="👋" title="Hey! What should we call you?" intro="Pick a nickname. People meet your vibe before your face, so keep your real name to yourself for now.">
      <Suspense fallback={<StepSkeleton />}>
        <IdentityLoader />
      </Suspense>
    </StepFrame>
  );
}

async function IdentityLoader() {
  const profile = await guardStep("identity");
  const supabase = await createClient();
  const [languages, mine] = await Promise.all([
    supabase.from("languages").select("code, name, native_name").order("sort_order").order("name"),
    supabase.from("user_languages").select("language_code").eq("user_id", profile.id),
  ]);
  if (languages.error) throw new Error("Couldn't load languages.");
  const chosen = (mine.data ?? []).map((l) => l.language_code);
  return (
    <IdentityForm
      languages={languages.data}
      defaults={{
        nickname: profile.nickname,
        gender: profile.gender,
        genderSelfDescription: profile.gender_self_description,
        languages: chosen.length > 0 ? chosen : ["en"],
      }}
    />
  );
}
