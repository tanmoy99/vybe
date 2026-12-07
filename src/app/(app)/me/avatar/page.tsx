import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { DEFAULT_AVATAR, parseAvatar } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/server";
import { AvatarBuilder } from "./avatar-builder";

export const metadata: Metadata = { title: "My avatar" };

export default function AvatarPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold">Make your avatar</h1>
      <p className="mt-1 mb-4 text-muted-foreground">Make it look like you. Takes about 30 seconds.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-ink/5" aria-label="Loading your avatar" />}>
        <Loader />
      </Suspense>
    </div>
  );
}

async function Loader() {
  const profile = await requireOnboardedProfile();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("avatar, profile_photo_id").eq("id", profile.id).single();
  return <AvatarBuilder initial={parseAvatar(data?.avatar) ?? DEFAULT_AVATAR} hasPhoto={Boolean(data?.profile_photo_id)} />;
}
