"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { PLAN_KIND_IDS } from "@/lib/plan-kinds";
import { createClient } from "@/lib/supabase/server";

export type Result = { ok: boolean; message: string; id?: string };

const uuid = z.uuid();

function friendly(message: string): string {
  if (/RATE_LIMITED/.test(message)) return "You're doing a lot at once. Please take a break and try again later.";
  if (/PLAN_TIME/.test(message)) return "Plans must start at least an hour from now and within 90 days.";
  if (/PLAN_FULL/.test(message)) return "This crew is full.";
  if (/PLAN_DECLINED/.test(message)) return "The host has picked their crew for this one. Find another plan or start your own!";
  if (/CREW_CONFLICT/.test(message)) return "This person can't join this crew.";
  if (/HOST_CANNOT_LEAVE/.test(message)) return "You're hosting. Cancel the plan instead.";
  if (/TOO_MANY_TAGS/.test(message)) return "Use up to 5 tags.";
  if (/NOTE_TOO_LONG/.test(message)) return "Keep your note under 200 characters.";
  if (/NOT_FOUND/.test(message)) return "That plan is no longer available.";
  if (/NOT_ALLOWED/.test(message)) return "You can't do that.";
  return "Something went wrong. Please try again.";
}

function refresh(id?: string) {
  revalidatePath("/plans");
  if (id) revalidatePath(`/plans/${id}`);
}

const planSchema = z.object({
  kind: z.enum(PLAN_KIND_IDS),
  title: z.string().trim().min(3, "Give your plan a title.").max(80, "Keep the title under 80 characters."),
  pitch: z.string().trim().max(600, "Keep the vibe under 600 characters."),
  area: z.string().trim().min(2, "Add a broad area like 'Inner West' or 'Online'.").max(60),
  startsAt: z.iso.datetime({ offset: true, message: "Pick a date and time." }),
  crewSize: z.number().int().min(2, "A crew needs at least 2 people.").max(20, "Crews are capped at 20."),
  tags: z.array(z.string().trim().min(1).max(24)).max(5, "Use up to 5 tags."),
});

export async function createPlanAction(input: z.input<typeof planSchema>): Promise<Result> {
  await requireOnboardedProfile();
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the plan details." };
  const d = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_plan", {
    p_kind: d.kind,
    p_title: d.title,
    p_pitch: d.pitch,
    p_area: d.area,
    p_starts: d.startsAt,
    p_crew_size: d.crewSize,
    p_tags: d.tags,
  });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh();
  return { ok: true, message: "Your plan is live.", id: data };
}

export async function requestToJoinAction(planId: string, note: string): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(planId).success) return { ok: false, message: "Invalid plan." };
  const trimmed = note.trim();
  if (trimmed.length > 200) return { ok: false, message: "Keep your note under 200 characters." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_to_join_plan", { p_plan: planId, p_note: trimmed || undefined });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh(planId);
  return { ok: true, message: "Request sent. The host will let you know." };
}

export async function respondAction(planId: string, userId: string, accept: boolean): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(planId).success || !uuid.safeParse(userId).success) return { ok: false, message: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_to_plan_request", { p_plan: planId, p_user: userId, p_accept: accept });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh(planId);
  return { ok: true, message: accept ? "Added to the crew." : "Declined." };
}

export async function leavePlanAction(planId: string): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(planId).success) return { ok: false, message: "Invalid plan." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_plan", { p_plan: planId });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh(planId);
  return { ok: true, message: "Done." };
}

export async function cancelPlanAction(planId: string): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(planId).success) return { ok: false, message: "Invalid plan." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_plan", { p_plan: planId });
  if (error) return { ok: false, message: friendly(error.message) };
  refresh(planId);
  return { ok: true, message: "Plan cancelled. Your crew has been told." };
}

export async function sendPlanMessageAction(planId: string, body: string): Promise<Result> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(planId).success) return { ok: false, message: "Invalid plan." };
  const text = body.trim();
  if (!text || text.length > 2000) return { ok: false, message: "Messages must be 1 to 2,000 characters." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("send_plan_message", { p_plan: planId, p_body: text });
  if (error) return { ok: false, message: /NOT_ALLOWED/.test(error.message) ? "This crew chat is closed." : friendly(error.message) };
  return { ok: true, message: "", id: data };
}
