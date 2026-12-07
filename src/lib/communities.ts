import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Hue } from "@/lib/hue";

export type Community = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  kind: "cultural" | "interest" | "local";
  hue: Hue;
  rules: string[];
  memberCount: number;
  interestCategoryId: number | null;
  joined: boolean;
};

export async function listCommunities(userId: string): Promise<Community[]> {
  const supabase = await createClient();
  const [{ data, error }, { data: mine }] = await Promise.all([
    supabase
      .from("communities")
      .select("id, slug, name, tagline, description, kind, hue, rules, member_count, interest_category_id")
      .eq("is_active", true)
      .order("name"),
    supabase.from("community_members").select("community_id").eq("user_id", userId),
  ]);
  if (error) throw new Error("Couldn't load communities.");
  const joined = new Set((mine ?? []).map((m) => m.community_id));
  return (data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline,
    description: c.description,
    kind: c.kind,
    hue: c.hue as Hue,
    rules: c.rules,
    memberCount: c.member_count,
    interestCategoryId: c.interest_category_id,
    joined: joined.has(c.id),
  }));
}

export type FeedPost = {
  id: string;
  kind: "discussion" | "story" | "poll";
  body: string;
  authorLabel: string;
  isAnonymous: boolean;
  isMine: boolean;
  createdAt: string;
  commentCount: number;
  reactions: Record<string, number>;
  myReactions: string[];
  poll: { id: string; label: string; votes: number }[] | null;
  myVote: string | null;
  hidden: boolean;
};

export async function getFeed(communityId: string, before: string | null = null): Promise<FeedPost[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("community_feed", {
    p_community: communityId,
    p_before: before ?? undefined,
    p_limit: 20,
  });
  if (error) throw new Error("Couldn't load posts.");
  return (data ?? []).map((p) => ({
    id: p.post_id,
    kind: p.kind,
    body: p.body,
    authorLabel: p.author_label,
    isAnonymous: p.is_anonymous,
    isMine: p.is_mine,
    createdAt: p.created_at,
    commentCount: p.comment_count,
    reactions: (p.reactions as Record<string, number>) ?? {},
    myReactions: p.my_reactions ?? [],
    poll: (p.poll as FeedPost["poll"]) ?? null,
    myVote: p.my_vote,
    hidden: p.hidden,
  }));
}

export type EventItem = {
  id: string;
  communitySlug: string;
  communityName: string;
  title: string;
  description: string | null;
  areaLabel: string;
  startsAt: string;
  endsAt: string | null;
  capacity: number | null;
  going: number;
  interested: number;
  myStatus: "going" | "interested" | null;
  isMine: boolean;
};

export async function getEvents(opts: { communityId?: string; mine?: boolean } = {}): Promise<EventItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("upcoming_events", {
    p_community: opts.communityId ?? undefined,
    p_mine: opts.mine ?? false,
  });
  if (error) throw new Error("Couldn't load events.");
  return (data ?? []).map((e) => ({
    id: e.event_id,
    communitySlug: e.community_slug,
    communityName: e.community_name,
    title: e.title,
    description: e.description,
    areaLabel: e.area_label,
    startsAt: e.starts_at,
    endsAt: e.ends_at,
    capacity: e.capacity,
    going: e.going,
    interested: e.interested,
    myStatus: e.my_status,
    isMine: e.is_mine,
  }));
}
