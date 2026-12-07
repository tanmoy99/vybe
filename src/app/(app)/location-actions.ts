"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export type SuburbOption = { id: number; name: string; state: string; inSydney: boolean; postcodes: string[] };

/** Search by suburb name prefix ("Belf") or by a full 4-digit postcode ("2191"). */
export async function searchSuburbsAction(query: string): Promise<SuburbOption[]> {
  await requireOnboardedProfile();
  const q = query.trim().replace(/[%_\\,()]/g, "");
  if (q.length < 2 || q.length > 50) return [];
  const isPostcode = /^\d{4}$/.test(q);
  if (/^\d+$/.test(q) && !isPostcode) return [];
  const supabase = await createClient();
  const base = supabase.from("suburbs").select("id, name, state, region_code, postcodes");
  const { data } = await (isPostcode ? base.contains("postcodes", [q]) : base.ilike("name", `${q}%`)).order("name").limit(20);
  return (data ?? [])
    .map((s) => ({ id: s.id, name: s.name, state: s.state, inSydney: s.region_code === "1GSYD", postcodes: s.postcodes ?? [] }))
    .sort((a, b) => Number(b.inSydney) - Number(a.inSydney))
    .slice(0, isPostcode ? 20 : 8);
}

const pointSchema = z.object({ lat: z.number().min(-44).max(-9), lon: z.number().min(112).max(154) });

/** Turns a one-off browser location into a suburb suggestion. The point is not stored or logged. */
export async function suggestSuburbAction(lat: number, lon: number): Promise<SuburbOption | null> {
  await requireOnboardedProfile();
  const parsed = pointSchema.safeParse({ lat, lon });
  if (!parsed.success) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("suggest_suburb", { lat: parsed.data.lat, lon: parsed.data.lon });
  const s = data?.[0];
  return s ? { id: s.id, name: s.name, state: s.state, inSydney: false, postcodes: [] } : null;
}

export async function setHomeSuburbAction(
  suburbId: number,
  source: "manual" | "browser_suggested",
): Promise<{ ok: boolean; message: string }> {
  const profile = await requireOnboardedProfile();
  if (!Number.isInteger(suburbId) || suburbId <= 0) return { ok: false, message: "Choose a suburb from the list." };
  const supabase = await createClient();
  // Update, then insert if there was no row. Not an upsert: PostgREST's upsert also writes user_id
  // in its UPDATE clause, and members may only update suburb_id and source (column grants).
  const updated = await supabase
    .from("user_location_preferences")
    .update({ suburb_id: suburbId, source })
    .eq("user_id", profile.id)
    .select("user_id");
  const { error } =
    updated.error || (updated.data ?? []).length > 0
      ? updated
      : await supabase.from("user_location_preferences").insert({ user_id: profile.id, suburb_id: suburbId, source });
  if (error) {
    if (/SUBURB_CHANGE_LIMIT/.test(error.message)) {
      return { ok: false, message: "You can change your home area 3 times in 30 days. Please try again later." };
    }
    return { ok: false, message: "We couldn't save your home area. Please try again." };
  }
  revalidatePath("/radar");
  revalidatePath("/me/privacy");
  return { ok: true, message: "Home area saved." };
}
