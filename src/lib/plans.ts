import "server-only";
import { createClient } from "@/lib/supabase/server";

export type PlanItem = {
  id: string;
  kind: string;
  title: string;
  pitch: string | null;
  areaLabel: string;
  startsAt: string;
  crewSize: number;
  crewCount: number;
  tags: string[];
  hostId: string;
  hostNickname: string;
  isHost: boolean;
  myStatus: "requested" | "in" | "declined" | "left" | null;
  sharedWithHost: number;
  cancelled: boolean;
};

type PlanRow = {
  plan_id: string;
  kind: string;
  title: string;
  pitch: string | null;
  area_label: string;
  starts_at: string;
  crew_size: number;
  crew_count: number;
  tags: string[] | null;
  host_id: string;
  host_nickname: string;
  is_host: boolean;
  my_status: string | null;
  shared_with_host: number;
  cancelled: boolean;
};

function toPlan(p: PlanRow): PlanItem {
  return {
    id: p.plan_id,
    kind: p.kind,
    title: p.title,
    pitch: p.pitch,
    areaLabel: p.area_label,
    startsAt: p.starts_at,
    crewSize: p.crew_size,
    crewCount: p.crew_count,
    tags: p.tags ?? [],
    hostId: p.host_id,
    hostNickname: p.host_nickname,
    isHost: p.is_host,
    myStatus: (p.my_status as PlanItem["myStatus"]) ?? null,
    sharedWithHost: p.shared_with_host,
    cancelled: p.cancelled,
  };
}

export async function getPlans(opts: { kind?: string; mine?: boolean } = {}): Promise<PlanItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("plan_feed", { p_kind: opts.kind, p_mine: opts.mine ?? false });
  if (error) throw new Error("Couldn't load plans.");
  return (data ?? []).map(toPlan);
}

export async function getPlan(id: string): Promise<PlanItem | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("plan_detail", { p_plan: id });
  if (error) throw new Error("Couldn't load this plan.");
  return data?.[0] ? toPlan(data[0]) : null;
}

export type PlanPerson = {
  userId: string;
  nickname: string;
  status: "in" | "requested";
  note: string | null;
  isHost: boolean;
};

/** Empty unless the viewer is in the crew. Hosts also get pending requests. */
export async function getPlanPeople(id: string): Promise<PlanPerson[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("plan_people", { p_plan: id });
  if (error) throw new Error("Couldn't load the crew.");
  return (data ?? []).map((p) => ({
    userId: p.user_id,
    nickname: p.nickname,
    status: p.status as PlanPerson["status"],
    note: p.note,
    isHost: p.is_host,
  }));
}

export type PlanMessage = { id: string; sender_id: string; body: string; created_at: string };

export async function getPlanMessages(id: string): Promise<PlanMessage[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("plan_messages")
    .select("id, sender_id, body, created_at")
    .eq("plan_id", id)
    .order("created_at", { ascending: false })
    .limit(150);
  return (data ?? []).reverse();
}
