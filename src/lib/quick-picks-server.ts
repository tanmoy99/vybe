import "server-only";
import { createClient } from "@/lib/supabase/server";
import { QUICK_PICK_PATHS } from "@/lib/quick-picks";

/** Resolves quick-pick paths ("food/cuisines/indian") to interest option ids. Missing paths are skipped. */
export async function getQuickPickIds(): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("interest_options")
    .select("id, slug, interest_subcategories!inner(slug, interest_categories!inner(slug))")
    .eq("is_active", true);
  if (error) throw new Error("Couldn't load interests.");
  const wanted = new Set(QUICK_PICK_PATHS);
  const ids = new Map<string, number>();
  for (const o of data ?? []) {
    const sub = o.interest_subcategories as unknown as { slug: string; interest_categories: { slug: string } };
    const path = `${sub.interest_categories.slug}/${sub.slug}/${o.slug}`;
    if (wanted.has(path)) ids.set(path, o.id);
  }
  return ids;
}
