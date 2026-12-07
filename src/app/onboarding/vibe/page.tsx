import type { Metadata } from "next";
import { Suspense } from "react";
import { QUICK_PICK_GROUPS } from "@/lib/quick-picks";
import { getQuickPickIds } from "@/lib/quick-picks-server";
import { createClient } from "@/lib/supabase/server";
import { guardStep, StepFrame, StepSkeleton } from "../step-frame";
import { VibeForm, type PickGroup } from "./vibe-form";

export const metadata: Metadata = { title: "Your vibes" };

export default function VibeStep() {
  return (
    <StepFrame emoji="🔥" title="What are you into?" intro="Tap at least 5. This is how we find your people, and plans you'll actually want to join.">
      <Suspense fallback={<StepSkeleton />}>
        <VibeLoader />
      </Suspense>
    </StepFrame>
  );
}

async function VibeLoader() {
  const profile = await guardStep("vibe");
  const supabase = await createClient();
  const [ids, { data: mine }, { data: prefs }] = await Promise.all([
    getQuickPickIds(),
    supabase.from("user_interests").select("option_id").eq("user_id", profile.id),
    supabase.from("profile_preferences").select("social_energy, conversation_depth").eq("user_id", profile.id).single(),
  ]);
  const groups: PickGroup[] = QUICK_PICK_GROUPS.map((g) => ({
    title: g.title,
    picks: g.picks.flatMap((p) => {
      const id = ids.get(p.path);
      return id ? [{ id, emoji: p.emoji, label: p.label }] : [];
    }),
  })).filter((g) => g.picks.length > 0);
  const offered = new Set(groups.flatMap((g) => g.picks.map((p) => p.id)));

  return (
    <VibeForm
      groups={groups}
      defaults={{
        picked: (mine ?? []).map((m) => m.option_id).filter((id) => offered.has(id)),
        socialEnergy: prefs?.social_energy ?? null,
        conversationDepth: prefs?.conversation_depth ?? null,
      }}
    />
  );
}
