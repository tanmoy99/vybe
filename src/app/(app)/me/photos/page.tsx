import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { parseAvatar } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/server";
import { PhotoManager, type MyPhoto } from "./photo-manager";

export const metadata: Metadata = { title: "Photos & avatar" };

export default function PhotosPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold">Photos &amp; avatar</h1>
      <p className="mt-1 mb-6 text-muted-foreground">You decide who sees each photo.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-ink/5" aria-label="Loading your photos" />}>
        <Loader />
      </Suspense>
    </div>
  );
}

async function Loader() {
  const profile = await requireOnboardedProfile();
  const supabase = await createClient();
  const [{ data: me }, { data: rows }] = await Promise.all([
    supabase.from("profiles").select("avatar, profile_photo_id").eq("id", profile.id).single(),
    supabase.from("profile_photos").select("id, path, visibility").eq("user_id", profile.id).order("position"),
  ]);
  const list = rows ?? [];
  const { data: signed } = list.length
    ? await supabase.storage.from("profile-photos").createSignedUrls(list.map((r) => r.path), 3600)
    : { data: [] };
  const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const photos: MyPhoto[] = list.map((r) => ({
    id: r.id,
    url: urls.get(r.path) ?? null,
    visibility: r.visibility === "connections" ? "connections" : "public",
  }));

  return <PhotoManager me={profile.id} photos={photos} pictureId={me?.profile_photo_id ?? null} avatar={parseAvatar(me?.avatar)} />;
}
