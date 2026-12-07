import "server-only";
import { cache } from "react";
import { getSessionUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

/** True only for a signed-in member with the 'admin' role. The database checks the role again on every admin read. */
export const isAdmin = cache(async () => {
  const user = await getSessionUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("has_role", { required: "admin" });
  return data === true;
});

export type AdminOverview = {
  totals: Record<
    | "members" | "onboarded" | "new_today" | "new_7d" | "new_30d" | "seen_today" | "seen_7d" | "seen_30d" | "active_7d"
    | "restricted" | "open_reports" | "with_photo" | "with_avatar" | "communities" | "upcoming_plans",
    number
  >;
  days: { day: string; signups: number; active: number }[];
  features: { key: string; total: number; d30: number; d7: number; people: number }[];
  intent: Record<string, number>;
  gender: Record<string, number>;
  ages: Record<string, number>;
  regions: { name: string; n: number }[];
  interests: { name: string; n: number }[];
  communities_top: { name: string; n: number }[];
};

export async function getAdminOverview(): Promise<AdminOverview> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_overview");
  if (error || !data) throw new Error("Couldn't load the overview.");
  return data as unknown as AdminOverview;
}

export const MEMBERS_PAGE = 50;

export async function getAdminMembers(search: string, page: number) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_members", {
    p_search: search || undefined,
    p_limit: MEMBERS_PAGE,
    p_offset: page * MEMBERS_PAGE,
  });
  if (error) throw new Error("Couldn't load members.");
  const rows = data ?? [];
  return { rows, total: rows.length ? Number(rows[0].total) : 0 };
}

export async function getAdminReports() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_reports");
  if (error) throw new Error("Couldn't load reports.");
  return data ?? [];
}

export const FEATURE_LABELS: Record<string, string> = {
  chat_messages: "Chat messages",
  chat_photos: "Photos sent in chats",
  chat_places: "Places shared in chats",
  connection_requests: "Connection requests",
  connections_made: "Connections made",
  radar_searches: "Radar searches",
  plans_created: "Plans created",
  plan_requests: "Plan join requests",
  plan_chat: "Plan group chat",
  community_joins: "Community joins",
  community_posts: "Community posts",
  comments: "Comments",
  reactions: "Reactions",
  poll_votes: "Poll votes",
  event_rsvps: "Event RSVPs",
  photos_uploaded: "Profile photos uploaded",
  interests_added: "Interests added",
  blocks: "Blocks",
  reports: "Reports",
};

/** Safety actions are tracked but never "the most used feature". */
export const SAFETY_FEATURES = new Set(["blocks", "reports"]);
