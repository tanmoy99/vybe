"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/vybe/form";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  discoverable: z.boolean(),
  paused: z.boolean(),
  hideFromLocal: z.boolean(),
  showAreaLabel: z.boolean(),
  maxTier: z.coerce.number().int().min(2).max(5),
});

export async function savePrivacyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireOnboardedProfile();
  const parsed = schema.safeParse({
    discoverable: formData.get("discoverable") === "on",
    paused: formData.get("paused") === "on",
    hideFromLocal: formData.get("hideFromLocal") === "on",
    showAreaLabel: formData.get("showAreaLabel") === "on",
    maxTier: formData.get("maxTier"),
  });
  if (!parsed.success) return { message: "Please check your choices." };

  const supabase = await createClient();
  const [privacy, discovery] = await Promise.all([
    supabase
      .from("user_privacy_settings")
      .update({
        discoverable: parsed.data.discoverable,
        discovery_paused: parsed.data.paused,
        hide_from_local: parsed.data.hideFromLocal,
        show_area_label: parsed.data.showAreaLabel,
      })
      .eq("user_id", profile.id),
    saveMaxTier(supabase, profile.id, parsed.data.maxTier),
  ]);
  if (privacy.error || discovery.error) return { message: "We couldn't save your settings. Please try again." };
  revalidatePath("/radar");
  return { ok: true, message: "Privacy settings saved." };
}

/** Update, then insert if missing. Not an upsert: members may only update max_tier, not user_id. */
async function saveMaxTier(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, maxTier: number) {
  const updated = await supabase.from("discovery_preferences").update({ max_tier: maxTier }).eq("user_id", userId).select("user_id");
  if (updated.error || (updated.data ?? []).length > 0) return updated;
  return supabase.from("discovery_preferences").insert({ user_id: userId, max_tier: maxTier });
}
