"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { avatarSchema } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/server";

export type LookResult = { ok: boolean; message: string; id?: string };

const uuid = z.uuid();
const visibility = z.enum(["public", "connections"]);
const FAILED: LookResult = { ok: false, message: "Something went wrong. Please try again." };

function refresh() {
  revalidatePath("/me");
  revalidatePath("/me/photos");
  revalidatePath("/me/avatar");
}

export async function saveAvatarAction(raw: unknown): Promise<LookResult> {
  await requireOnboardedProfile();
  const parsed = avatarSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "That avatar couldn't be saved." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_my_avatar", { p_avatar: parsed.data });
  if (error) return FAILED;
  refresh();
  return { ok: true, message: "Avatar saved." };
}

/** Called after the browser has uploaded the file to the member's own Storage folder. */
export async function addPhotoAction(input: { path: string; visibility: string; width: number; height: number }): Promise<LookResult> {
  const profile = await requireOnboardedProfile();
  const parsed = z
    .object({
      path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/),
      visibility,
      width: z.number().int().min(1).max(5000),
      height: z.number().int().min(1).max(5000),
    })
    .safeParse(input);
  if (!parsed.success || !parsed.data.path.startsWith(`${profile.id}/`)) return FAILED;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_profile_photo", {
    p_path: parsed.data.path,
    p_visibility: parsed.data.visibility,
    p_width: parsed.data.width,
    p_height: parsed.data.height,
  });
  if (error) {
    // Don't leave an orphaned file behind.
    await supabase.storage.from("profile-photos").remove([parsed.data.path]);
    if (/VYBE_PHOTO_LIMIT/.test(error.message)) return { ok: false, message: "You can have up to 6 photos. Remove one to add another." };
    return FAILED;
  }
  refresh();
  return { ok: true, message: "Photo added.", id: data };
}

export async function setPhotoVisibilityAction(id: string, next: string): Promise<LookResult> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(id).success || !visibility.safeParse(next).success) return FAILED;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_profile_photo_visibility", { p_photo: id, p_visibility: next });
  if (error) return FAILED;
  refresh();
  return { ok: true, message: next === "public" ? "Everyone can see this photo." : "Only your connections can see this photo." };
}

export async function deletePhotoAction(id: string): Promise<LookResult> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(id).success) return FAILED;
  const supabase = await createClient();
  const { data: path, error } = await supabase.rpc("delete_profile_photo", { p_photo: id });
  if (error) return FAILED;
  if (path) await supabase.storage.from("profile-photos").remove([path]);
  refresh();
  return { ok: true, message: "Photo removed." };
}

/** Someone's photos that the viewer is allowed to see (RLS decides), with short-lived links. */
export async function viewablePhotosAction(personId: string): Promise<{ id: string; url: string; width: number | null; height: number | null }[]> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(personId).success) return [];
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("profile_photos")
    .select("id, path, width, height")
    .eq("user_id", personId)
    .order("position")
    .limit(6);
  if (!rows?.length) return [];
  const { data: signed } = await supabase.storage.from("profile-photos").createSignedUrls(rows.map((r) => r.path), 3600);
  const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return rows.flatMap((r) => {
    const url = urls.get(r.path);
    return url ? [{ id: r.id, url, width: r.width, height: r.height }] : [];
  });
}

/** id = a photo to use as your picture, or null to show your avatar. */
export async function setProfilePictureAction(id: string | null): Promise<LookResult> {
  await requireOnboardedProfile();
  if (id !== null && !uuid.safeParse(id).success) return FAILED;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_profile_picture", { p_photo: id as string });
  if (error) return FAILED;
  refresh();
  return { ok: true, message: id ? "Profile picture updated." : "Showing your avatar." };
}
