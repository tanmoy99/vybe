import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, type Db } from "./harness";
import { makeMember, seedTestGeography } from "./members";

let db: Db;
let community: string;

beforeAll(async () => {
  db = await createDb();
  await seedTestGeography(db);
  const { rows } = await db.query<{ id: string }>("select id from public.communities where slug = 'night-drive-club'");
  community = rows[0].id;
});

const q = <T = Record<string, unknown>>(uid: string, sql: string, params: unknown[] = []) =>
  as(db, "authenticated", uid, async (tx) => (await tx.query<T>(sql, params)).rows);

async function joined() {
  const id = await makeMember(db);
  await q(id, "select public.join_community($1)", [community]);
  return id;
}

const post = async (uid: string, body: string, kind = "discussion", anonymous = false, poll: string[] | null = null) =>
  (await q<{ id: string }>(uid, "select public.create_post($1, $2::public.post_kind, $3, $4, $5::text[]) as id", [community, kind, body, anonymous, poll ? `{${poll.map((p) => `"${p}"`).join(",")}}` : null]))[0].id;

const feed = (uid: string) =>
  q<{ post_id: string; author_label: string; body: string; is_mine: boolean; poll: { id: string; votes: number }[] | null }>(
    uid,
    "select * from public.community_feed($1)",
    [community],
  );

describe("communities", () => {
  it("seeds the communities from the brief with no fake members or posts", async () => {
    const { rows } = await db.query<{ name: string; member_count: number }>("select name, member_count from public.communities");
    expect(rows.map((r) => r.name)).toEqual(
      expect.arrayContaining(["Bengali Community", "South Asian Circle", "International Students", "Sydney Newcomers", "Night Drive Club", "Deep Conversations"]),
    );
    const { rows: posts } = await db.query("select 1 from public.community_posts");
    expect(posts).toHaveLength(0);
  });

  it("must join before posting, and membership counts update", async () => {
    const outsider = await makeMember(db);
    await expect(post(outsider, "hello")).rejects.toThrow(/VYBE_JOIN_FIRST/);
    const before = (await db.query<{ member_count: number }>("select member_count from public.communities where id = $1", [community])).rows[0].member_count;
    await q(outsider, "select public.join_community($1)", [community]);
    const after = (await db.query<{ member_count: number }>("select member_count from public.communities where id = $1", [community])).rows[0].member_count;
    expect(after).toBe(before + 1);
    await expect(post(outsider, "Sunrise at Bald Hill anyone?")).resolves.toBeTypeOf("string");
  });

  it("members can't write posts directly or forge authors", async () => {
    const a = await joined();
    const b = await joined();
    await expect(
      q(a, "insert into public.community_posts (community_id, author_id, body) values ($1, $2, 'forged')", [community, b]),
    ).rejects.toThrow(/permission denied/);
  });

  it("anonymous stories never reveal the author to others", async () => {
    const author = await joined();
    const reader = await joined();
    const id = await post(author, "I moved here alone last year...", "story");
    const row = (await feed(reader)).find((p) => p.post_id === id)!;
    expect(row.author_label).toBe("Anonymous member");
    expect(row.is_mine).toBe(false);
    expect(Object.keys(row)).not.toContain("author_id");
    expect((await feed(author)).find((p) => p.post_id === id)?.is_mine).toBe(true);
  });

  it("hides posts and comments between people who blocked each other", async () => {
    const a = await joined();
    const b = await joined();
    const id = await post(a, "Coastal run Saturday?");
    await q(b, "select public.add_comment($1, 'I''m in')", [id]);
    await q(a, "select public.block_user($1)", [b]);
    expect((await feed(b)).map((p) => p.post_id)).not.toContain(id);
    const comments = await q(a, "select * from public.post_comments($1)", [id]);
    expect(comments).toHaveLength(0);
    await expect(q(b, "select public.add_comment($1, 'hello?')", [id])).rejects.toThrow(/VYBE_NOT_FOUND/);
  });

  it("only moderators can hide content, and it's logged", async () => {
    const author = await joined();
    const member = await joined();
    const mod = await joined();
    await db.query("update public.community_members set role = 'moderator' where user_id = $1 and community_id = $2", [mod, community]);
    const id = await post(author, "spammy link");
    await expect(q(member, "select public.moderate_content('post', $1, true, 'spam')", [id])).rejects.toThrow(/VYBE_NOT_ALLOWED/);
    await q(mod, "select public.moderate_content('post', $1, true, 'spam')", [id]);
    expect((await feed(member)).map((p) => p.post_id)).not.toContain(id);
    expect((await feed(mod)).map((p) => p.post_id)).toContain(id);
    const { rows } = await db.query("select 1 from public.moderation_actions where target_id = $1 and action = 'hide_post'", [id]);
    expect(rows).toHaveLength(1);
  });

  it("community bans remove and block rejoining", async () => {
    const troll = await joined();
    const admin = await makeMember(db);
    await db.query("insert into public.user_roles (user_id, role) values ($1, 'admin')", [admin]);
    await q(admin, "select public.community_ban($1, $2, 'harassment')", [community, troll]);
    await expect(q(troll, "select public.join_community($1)", [community])).rejects.toThrow(/VYBE_COMMUNITY_BANNED/);
  });

  it("polls allow one vote per member, changeable", async () => {
    const a = await joined();
    const b = await joined();
    const id = await post(a, "Best lookout?", "poll", false, ["Bald Hill", "Sublime Point", "Kurnell"]);
    const options = (await feed(b)).find((p) => p.post_id === id)!.poll!;
    await q(b, "select public.vote_poll($1, $2)", [id, options[0].id]);
    await q(b, "select public.vote_poll($1, $2)", [id, options[1].id]);
    const after = (await feed(b)).find((p) => p.post_id === id)!.poll!;
    expect(after.map((o) => o.votes)).toEqual([0, 1, 0]);
  });

  it("reports on posts snapshot the content", async () => {
    const a = await joined();
    const b = await joined();
    const id = await post(a, "rude post", "story");
    await q(b, "select public.report_content('post', $1, 'harassment')", [id]);
    const { rows } = await db.query<{ target_user_id: string; snapshot: { body: string } }>("select * from public.reports where target_id = $1", [id]);
    expect(rows[0]).toMatchObject({ target_user_id: a, snapshot: { body: "rude post" } });
  });

  it("rate-limits posting", async () => {
    const a = await joined();
    for (let i = 0; i < 10; i++) await post(a, `post ${i}`);
    await expect(post(a, "one more")).rejects.toThrow(/VYBE_RATE_LIMITED/);
  });
});

describe("events", () => {
  const inDays = (d: number) => new Date(Date.now() + d * 86400000).toISOString();

  it("members create events with a broad area and capacity is enforced", async () => {
    const host = await joined();
    const [{ id }] = await q<{ id: string }>(host, "select public.create_event($1, 'Sunrise drive to Bald Hill', 'Meet at a public car park', 'Southern Sydney', $2, null, 2) as id", [community, inDays(3)]);
    const b = await joined();
    const c = await joined();
    await q(b, "select public.rsvp_event($1, 'going')", [id]);
    await expect(q(c, "select public.rsvp_event($1, 'going')", [id])).rejects.toThrow(/VYBE_EVENT_FULL/);
    await q(c, "select public.rsvp_event($1, 'interested')", [id]);
    const [ev] = await q<{ going: number; interested: number }>(c, "select * from public.upcoming_events($1)", [community]);
    expect(ev).toMatchObject({ going: 2, interested: 1 });
  });

  it("events must be in the future and non-members can't RSVP", async () => {
    const host = await joined();
    await expect(q(host, "select public.create_event($1, 'Past', null, 'Online', $2, null, null)", [community, inDays(-1)])).rejects.toThrow(/VYBE_EVENT_TIME/);
    const [{ id }] = await q<{ id: string }>(host, "select public.create_event($1, 'Game night', null, 'Online', $2, null, null) as id", [community, inDays(2)]);
    const outsider = await makeMember(db);
    await expect(q(outsider, "select public.rsvp_event($1, 'going')", [id])).rejects.toThrow(/VYBE_JOIN_FIRST/);
  });
});
