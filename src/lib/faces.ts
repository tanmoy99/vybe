import "server-only";
import type { Face } from "@/components/vybe/person-avatar";
import { createClient } from "@/lib/supabase/server";

/** Signed photo links last an hour; pages are rendered per request, so they're always fresh. */
const URL_TTL_SECONDS = 60 * 60;

/**
 * How to draw each person: avatar recipe plus a signed photo URL when the viewer may see it.
 * Visibility is decided in the database (faces() and Storage policies), never here.
 */
export async function getFaces(ids: string[]): Promise<Record<string, Face>> {
  const unique = [...new Set(ids)].filter(Boolean).slice(0, 200);
  if (unique.length === 0) return {};
  const supabase = await createClient();
  const { data } = await supabase.rpc("faces", { p_ids: unique });
  const rows = data ?? [];

  const paths = rows.map((r) => r.photo_path).filter((p): p is string => Boolean(p));
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("profile-photos").createSignedUrls(paths, URL_TTL_SECONDS);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }

  return Object.fromEntries(
    rows.map((r) => [r.person_id, { avatar: r.avatar, photoUrl: r.photo_path ? (urls.get(r.photo_path) ?? null) : null }]),
  );
}

export async function getFace(id: string): Promise<Face | null> {
  return (await getFaces([id]))[id] ?? null;
}
