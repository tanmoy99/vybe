"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { getFeed, type FeedPost } from "@/lib/communities";
import { createClient } from "@/lib/supabase/server";

export type Result = { ok: boolean; message: string };

const uuid = z.uuid();

function friendly(message: string): string {
  if (/RATE_LIMITED/.test(message)) return "You're posting a lot. Please take a break and try again later.";
  if (/JOIN_FIRST/.test(message)) return "Join this community first.";
  if (/COMMUNITY_BANNED/.test(message)) return "You can't join this community.";
  if (/POLL_OPTIONS/.test(message)) return "Polls need 2 to 6 options.";
  if (/EVENT_TIME/.test(message)) return "Events must start at least an hour from now and within 6 months.";
  if (/EVENT_FULL/.test(message)) return "This event is full. You can still mark yourself as interested.";
  if (/NOT_ALLOWED/.test(message)) return "You don't have permission to do that.";
  if (/NOT_FOUND/.test(message)) return "That's no longer available.";
  return "Something went wrong. Please try again.";
}

function refresh(slug: string) {
  revalidatePath(`/communities/${slug}`);
  revalidatePath("/worlds");
}

export async function joinCommunityAction(id: string, slug: string, join: boolean): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(id).success) return { ok: false, message: "Invalid community." };
  const supabase = await createClient();
  const { error } = join
    ? await supabase.rpc("join_community", { p_community: id })
    : await supabase.rpc("leave_community", { p_community: id });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh(slug);
  return { ok: true, message: join ? "Welcome in!" : "You've left the community." };
}

const postSchema = z.object({
  communityId: z.uuid(),
  slug: z.string(),
  kind: z.enum(["discussion", "story", "poll"]),
  body: z.string().trim().min(1, "Write something first.").max(2000, "Keep it under 2,000 characters."),
  anonymous: z.boolean(),
  pollOptions: z.array(z.string().trim().max(80)).max(6),
});

export async function createPostAction(input: z.input<typeof postSchema>): Promise<Result> {
  await requireOnboardedProfile();
  const parsed = postSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check your post." };
  const d = parsed.data;
  const options = d.pollOptions.filter(Boolean);
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_post", {
    p_community: d.communityId,
    p_kind: d.kind,
    p_body: d.body,
    p_anonymous: d.anonymous || d.kind === "story",
    p_poll_options: d.kind === "poll" ? options : undefined,
  });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh(d.slug);
  return { ok: true, message: "Posted." };
}

export async function addCommentAction(postId: string, body: string): Promise<Result> {
  await requireOnboardedProfile();
  const text = body.trim();
  if (!uuid.safeParse(postId).success || !text || text.length > 1000) return { ok: false, message: "Comments can be 1 to 1,000 characters." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_comment", { p_post: postId, p_body: text });
  if (error) return { ok: false, message: friendly(error.message) };
  return { ok: true, message: "" };
}

export async function loadCommentsAction(postId: string) {
  await requireOnboardedProfile();
  if (!uuid.safeParse(postId).success) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("post_comments", { p_post: postId });
  return (data ?? []).map((c) => ({
    id: c.comment_id,
    body: c.body,
    authorLabel: c.author_label,
    isMine: c.is_mine,
    createdAt: c.created_at,
    hidden: c.hidden,
  }));
}

export async function toggleReactionAction(postId: string, emoji: string): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(postId).success || !["heart", "fire", "laugh", "hug", "wow"].includes(emoji)) return { ok: false, message: "" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("toggle_reaction", { p_post: postId, p_emoji: emoji });
  return error ? { ok: false, message: friendly(error.message) } : { ok: true, message: "" };
}

export async function votePollAction(postId: string, optionId: string): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(postId).success || !uuid.safeParse(optionId).success) return { ok: false, message: "" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("vote_poll", { p_post: postId, p_option: optionId });
  return error ? { ok: false, message: friendly(error.message) } : { ok: true, message: "" };
}

export async function deleteMineAction(type: "post" | "comment", id: string): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(id).success) return { ok: false, message: "" };
  const supabase = await createClient();
  const { error } =
    type === "post" ? await supabase.rpc("delete_my_post", { p_post: id }) : await supabase.rpc("delete_my_comment", { p_comment: id });
  return error ? { ok: false, message: friendly(error.message) } : { ok: true, message: "Deleted." };
}

export async function moderateAction(type: "post" | "comment", id: string, hide: boolean): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(id).success) return { ok: false, message: "" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("moderate_content", { p_type: type, p_id: id, p_hide: hide });
  return error ? { ok: false, message: friendly(error.message) } : { ok: true, message: hide ? "Hidden." : "Restored." };
}

/** before = null loads the newest page. */
export async function loadMorePostsAction(communityId: string, before: string | null): Promise<FeedPost[]> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(communityId).success) return [];
  return getFeed(communityId, before);
}

const eventSchema = z.object({
  communityId: z.uuid(),
  slug: z.string(),
  title: z.string().trim().min(3, "Give it a title.").max(100),
  description: z.string().trim().max(1500),
  area: z.string().trim().min(2, "Add a broad area like 'Inner West' or 'Online'.").max(60),
  startsAt: z.iso.datetime({ offset: true }),
  capacity: z.number().int().min(2).max(500).nullable(),
});

export async function createEventAction(input: z.input<typeof eventSchema>): Promise<Result> {
  await requireOnboardedProfile();
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the event details." };
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_event", {
    p_community: d.communityId,
    p_title: d.title,
    p_description: d.description,
    p_area: d.area,
    p_starts: d.startsAt,
    // Both are nullable in SQL; generated types don't express that for function args.
    p_ends: null as unknown as string,
    p_capacity: (d.capacity ?? null) as unknown as number,
  });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh(d.slug);
  revalidatePath("/events");
  return { ok: true, message: "Event created." };
}

export async function rsvpAction(eventId: string, status: "going" | "interested" | null): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(eventId).success) return { ok: false, message: "" };
  const supabase = await createClient();
  const { error } = status
    ? await supabase.rpc("rsvp_event", { p_event: eventId, p_status: status })
    : await supabase.rpc("cancel_rsvp", { p_event: eventId });
  if (error) return { ok: false, message: friendly(error.message) };
  revalidatePath("/events");
  return { ok: true, message: "" };
}
