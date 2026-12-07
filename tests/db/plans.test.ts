import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, type Db } from "./harness";
import { makeMember, seedTestGeography } from "./members";

let db: Db;

beforeAll(async () => {
  db = await createDb();
  await seedTestGeography(db);
});

const q = <T = Record<string, unknown>>(uid: string, sql: string, params: unknown[] = []) =>
  as(db, "authenticated", uid, async (tx) => (await tx.query<T>(sql, params)).rows);

const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

async function plan(host: string, opts: { crew?: number; starts?: string; kind?: string; tags?: string[] } = {}) {
  const rows = await q<{ id: string }>(
    host,
    "select public.create_plan($1, 'Jervis Bay road trip', 'Leaving early, good playlist guaranteed', 'South Coast', $2, $3, $4::text[]) as id",
    [opts.kind ?? "road_trip", opts.starts ?? inDays(3), opts.crew ?? 4, `{${(opts.tags ?? []).join(",")}}`],
  );
  return rows[0].id;
}

const ask = (uid: string, id: string, note: string | null = null) => q(uid, "select public.request_to_join_plan($1, $2)", [id, note]);
const respond = (host: string, id: string, user: string, accept: boolean) =>
  q(host, "select public.respond_to_plan_request($1, $2, $3)", [id, user, accept]);
const people = (uid: string, id: string) =>
  q<{ user_id: string; status: string; note: string | null; is_host: boolean }>(uid, "select * from public.plan_people($1)", [id]);
const detail = async (uid: string, id: string) =>
  (await q<{ crew_count: number; my_status: string | null; is_host: boolean }>(uid, "select * from public.plan_detail($1)", [id]))[0];

describe("plans", () => {
  it("creates a plan with the host already in the crew and normalised tags", async () => {
    const host = await makeMember(db);
    const id = await plan(host, { tags: ["Chill", "chill", " Early Start "] });
    const d = await detail(host, id);
    expect(d).toMatchObject({ crew_count: 1, my_status: "in", is_host: true });
    const { rows } = await db.query<{ tags: string[] }>("select tags from public.plans where id = $1", [id]);
    expect(rows[0].tags.sort()).toEqual(["chill", "early start"]);
  });

  it("rejects plans in the past or too far ahead, and direct writes", async () => {
    const host = await makeMember(db);
    await expect(plan(host, { starts: inDays(-1) })).rejects.toThrow(/VYBE_PLAN_TIME/);
    await expect(plan(host, { starts: inDays(200) })).rejects.toThrow(/VYBE_PLAN_TIME/);
    await expect(
      q(host, "insert into public.plans (host_id, kind, title, area_label, starts_at, crew_size) values ($1, 'hike', 'x x x', 'Online', now() + interval '2 days', 3)", [host]),
    ).rejects.toThrow(/permission denied/);
    await expect(q(host, "select * from public.plan_members")).rejects.toThrow(/permission denied/);
  });

  it("only the host sees requests and notes; outsiders see counts, never the crew", async () => {
    const host = await makeMember(db);
    const asker = await makeMember(db);
    const outsider = await makeMember(db);
    const id = await plan(host);
    await ask(asker, id, "I have a roof box and snacks");

    const hostView = await people(host, id);
    expect(hostView.find((p) => p.user_id === asker)).toMatchObject({ status: "requested", note: "I have a roof box and snacks" });
    expect(await people(asker, id)).toHaveLength(0);
    expect(await people(outsider, id)).toHaveLength(0);
    expect((await detail(asker, id)).my_status).toBe("requested");

    const notes = await db.query("select 1 from public.notifications where user_id = $1 and kind = 'plan'", [host]);
    expect(notes.rows).toHaveLength(1);
  });

  it("accepted members join the crew, see each other and can chat; others can't read the chat", async () => {
    const host = await makeMember(db);
    const a = await makeMember(db);
    const outsider = await makeMember(db);
    const id = await plan(host);
    await ask(a, id);
    await respond(host, id, a, true);

    expect((await detail(a, id)).crew_count).toBe(2);
    const crew = await people(a, id);
    expect(crew.map((p) => p.user_id).sort()).toEqual([host, a].sort());
    expect(crew.every((p) => p.note === null)).toBe(true);

    await q(a, "select public.send_plan_message($1, 'Meet at Central at 7?')", [id]);
    expect(await q(host, "select body from public.plan_messages where plan_id = $1", [id])).toHaveLength(1);
    expect(await q(outsider, "select body from public.plan_messages where plan_id = $1", [id])).toHaveLength(0);
    await expect(q(outsider, "select public.send_plan_message($1, 'hi')", [id])).rejects.toThrow(/VYBE_NOT_ALLOWED/);
    await expect(
      q(outsider, "insert into public.plan_messages (plan_id, sender_id, body) values ($1, $2, 'forged')", [id, outsider]),
    ).rejects.toThrow(/permission denied/);
  });

  it("enforces crew size", async () => {
    const host = await makeMember(db);
    const a = await makeMember(db);
    const b = await makeMember(db);
    const id = await plan(host, { crew: 2 });
    await ask(a, id);
    await ask(b, id);
    await respond(host, id, a, true);
    await expect(respond(host, id, b, true)).rejects.toThrow(/VYBE_PLAN_FULL/);
    const c = await makeMember(db);
    await expect(ask(c, id)).rejects.toThrow(/VYBE_PLAN_FULL/);
  });

  it("a declined request can't be re-sent, and leaving frees a seat", async () => {
    const host = await makeMember(db);
    const a = await makeMember(db);
    const b = await makeMember(db);
    const id = await plan(host, { crew: 2 });
    await ask(a, id);
    await respond(host, id, a, false);
    await expect(ask(a, id)).rejects.toThrow(/VYBE_PLAN_DECLINED/);

    await ask(b, id);
    await respond(host, id, b, true);
    await q(b, "select public.leave_plan($1)", [id]);
    expect((await detail(host, id)).crew_count).toBe(1);
    await expect(q(b, "select public.send_plan_message($1, 'still here?')", [id])).rejects.toThrow(/VYBE_NOT_ALLOWED/);
    await expect(q(host, "select public.leave_plan($1)", [id])).rejects.toThrow(/VYBE_HOST_CANNOT_LEAVE/);
  });

  it("blocks hide plans and keep blocked people out of the same crew", async () => {
    const host = await makeMember(db);
    const a = await makeMember(db);
    const b = await makeMember(db);
    const id = await plan(host);

    await q(host, "select public.block_user($1)", [a]);
    expect((await q<{ plan_id: string }>(a, "select plan_id from public.plan_feed()")).map((r) => r.plan_id)).not.toContain(id);
    await expect(ask(a, id)).rejects.toThrow(/VYBE_NOT_FOUND/);

    const c = await makeMember(db);
    await ask(b, id);
    await ask(c, id);
    await respond(host, id, b, true);
    await q(b, "select public.block_user($1)", [c]);
    await expect(respond(host, id, c, true)).rejects.toThrow(/VYBE_CREW_CONFLICT/);
  });

  it("only the host can accept or cancel; cancelling notifies the crew and closes the chat", async () => {
    const host = await makeMember(db);
    const a = await makeMember(db);
    const b = await makeMember(db);
    const id = await plan(host);
    await ask(a, id);
    await ask(b, id);
    await expect(respond(a, id, b, true)).rejects.toThrow(/VYBE_NOT_ALLOWED/);
    await respond(host, id, a, true);
    await expect(q(a, "select public.cancel_plan($1)", [id])).rejects.toThrow(/VYBE_NOT_ALLOWED/);

    await q(host, "select public.cancel_plan($1)", [id]);
    expect((await q<{ plan_id: string }>(b, "select plan_id from public.plan_feed()")).map((r) => r.plan_id)).not.toContain(id);
    expect((await q<{ plan_id: string }>(a, "select plan_id from public.plan_feed(null, true)")).map((r) => r.plan_id)).toContain(id);
    await expect(q(a, "select public.send_plan_message($1, 'oh no')", [id])).rejects.toThrow(/VYBE_NOT_ALLOWED/);
    const notes = await db.query("select title from public.notifications where user_id = $1 and title = 'A plan was cancelled'", [a]);
    expect(notes.rows).toHaveLength(1);
  });

  it("filters the feed by kind and counts interests shared with the host", async () => {
    const host = await makeMember(db);
    const viewer = await makeMember(db);
    const hike = await plan(host, { kind: "hike" });
    const rows = await q<{ plan_id: string; shared_with_host: number }>(viewer, "select * from public.plan_feed('hike')");
    expect(rows.map((r) => r.plan_id)).toContain(hike);
    expect(rows.find((r) => r.plan_id === hike)!.shared_with_host).toBe(5);
    expect((await q<{ kind: string }>(viewer, "select kind from public.plan_feed('gaming')")).map((r) => r.kind)).not.toContain("hike");
  });

  it("anonymous visitors can't call plan functions", async () => {
    await expect(as(db, "anon", null, (tx) => tx.query("select * from public.plan_feed()"))).rejects.toThrow(/permission denied/);
  });
});
