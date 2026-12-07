import { randomUUID } from "node:crypto";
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

const photoPath = (owner: string) => `${owner}/${randomUUID()}.jpg`;
const addPhoto = async (owner: string, visibility = "public", path = photoPath(owner)) =>
  (await q<{ id: string }>(owner, "select public.add_profile_photo($1, $2, 800, 1000) as id", [path, visibility]))[0].id;
const visiblePhotos = (viewer: string, owner: string) =>
  q<{ id: string }>(viewer, "select id from public.profile_photos where user_id = $1", [owner]);
const face = async (viewer: string, person: string) =>
  (await q<{ avatar: unknown; photo_path: string | null }>(viewer, "select avatar, photo_path from public.faces(array[$1]::uuid[])", [person]))[0];

/** Superuser shortcut: an active match with a conversation, as accepting a request would create. */
async function matchAndChat(a: string, b: string) {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const m = await db.query<{ id: string }>("insert into public.matches (user_a, user_b, kind) values ($1, $2, 'friendship') returning id", [lo, hi]);
  const c = await db.query<{ id: string }>("insert into public.conversations (match_id) values ($1) returning id", [m.rows[0].id]);
  const conv = c.rows[0].id;
  await db.query("insert into public.conversation_members (conversation_id, user_id) values ($1, $2), ($1, $3)", [conv, a, b]);
  return { matchId: m.rows[0].id, conv };
}

describe("profile photos", () => {
  it("public photos are visible to members; connections-only photos only to matches", async () => {
    const owner = await makeMember(db);
    const stranger = await makeMember(db);
    const friend = await makeMember(db);
    await matchAndChat(owner, friend);

    const pub = await addPhoto(owner, "public");
    const priv = await addPhoto(owner, "connections");

    expect((await visiblePhotos(owner, owner)).map((r) => r.id).sort()).toEqual([pub, priv].sort());
    expect((await visiblePhotos(stranger, owner)).map((r) => r.id)).toEqual([pub]);
    expect((await visiblePhotos(friend, owner)).map((r) => r.id).sort()).toEqual([pub, priv].sort());
  });

  it("the first photo becomes the profile picture, and faces() hides it from people who may not see it", async () => {
    const owner = await makeMember(db);
    const stranger = await makeMember(db);
    const path = photoPath(owner);
    await addPhoto(owner, "connections", path);

    expect((await face(owner, owner)).photo_path).toBe(path);
    expect((await face(stranger, owner)).photo_path).toBeNull();

    // Switching back to the avatar hides the photo even from the owner's own face.
    await q(owner, "select public.set_profile_picture(null)");
    expect((await face(owner, owner)).photo_path).toBeNull();
  });

  it("blocking hides photos and faces both ways", async () => {
    const owner = await makeMember(db);
    const blocked = await makeMember(db);
    await addPhoto(owner, "public");
    await db.query("insert into public.blocks (blocker_id, blocked_id) values ($1, $2)", [owner, blocked]);
    expect(await visiblePhotos(blocked, owner)).toEqual([]);
    expect(await q(blocked, "select * from public.faces(array[$1]::uuid[])", [owner])).toEqual([]);
  });

  it("only allows six photos, in the owner's own folder, and no direct writes", async () => {
    const owner = await makeMember(db);
    const other = await makeMember(db);
    await expect(addPhoto(owner, "public", photoPath(other))).rejects.toThrow(/Not your folder/);
    for (let i = 0; i < 6; i++) await addPhoto(owner);
    await expect(addPhoto(owner)).rejects.toThrow(/VYBE_PHOTO_LIMIT/);
    await expect(
      q(owner, "insert into public.profile_photos (user_id, path) values ($1, $2)", [owner, photoPath(owner)]),
    ).rejects.toThrow(/permission denied/);
  });

  it("members can only change, delete or pick their own photos", async () => {
    const owner = await makeMember(db);
    const other = await makeMember(db);
    const id = await addPhoto(owner, "public");

    await q(other, "select public.set_profile_photo_visibility($1, 'connections')", [id]);
    expect((await db.query<{ visibility: string }>("select visibility from public.profile_photos where id = $1", [id])).rows[0].visibility).toBe("public");
    expect((await q<{ p: string | null }>(other, "select public.delete_profile_photo($1) as p", [id]))[0].p).toBeNull();
    await expect(q(other, "select public.set_profile_picture($1)", [id])).rejects.toThrow(/Not your photo/);

    const removed = await q<{ p: string }>(owner, "select public.delete_profile_photo($1) as p", [id]);
    expect(removed[0].p).toMatch(new RegExp(`^${owner}/`));
    // Deleting the profile picture falls back to the avatar.
    expect((await db.query("select profile_photo_id from public.profiles where id = $1", [owner])).rows[0]).toEqual({ profile_photo_id: null });
  });

  it("saves an avatar recipe and rejects oversized ones", async () => {
    const me = await makeMember(db);
    await q(me, "select public.save_my_avatar($1::jsonb)", [JSON.stringify({ skin: 3, hair: "curly", hairColor: 2 })]);
    expect((await face(me, me)).avatar).toEqual({ skin: 3, hair: "curly", hairColor: 2 });
    await expect(q(me, "select public.save_my_avatar($1::jsonb)", [JSON.stringify({ x: "y".repeat(2000) })])).rejects.toThrow(/Bad avatar/);
  });
});

describe("chat attachments", () => {
  const send = (uid: string, conv: string, kind: string, body: string, attachment: unknown) =>
    q(uid, "insert into public.messages (conversation_id, sender_id, body, kind, attachment) values ($1, $2, $3, $4, $5::jsonb)", [
      conv,
      uid,
      body,
      kind,
      attachment === null ? null : JSON.stringify(attachment),
    ]);

  it("accepts photos stored in the conversation's folder and places with Google Maps links", async () => {
    const a = await makeMember(db);
    const b = await makeMember(db);
    const { conv } = await matchAndChat(a, b);
    await send(a, conv, "image", "📷 Photo", { path: `${conv}/${randomUUID()}.jpg`, width: 1200, height: 900 });
    await send(a, conv, "location", "📍 Bald Hill", { name: "Bald Hill", lat: -34.2266, lng: 150.9827 });
    await send(b, conv, "location", "📍 Cronulla", { name: "Cronulla", url: "https://maps.app.goo.gl/abc123XYZ" });
    const rows = await q<{ kind: string }>(b, "select kind from public.messages where conversation_id = $1 order by created_at", [conv]);
    expect(rows.map((r) => r.kind).sort()).toEqual(["image", "location", "location"]);
  });

  it("rejects photos from another conversation, non-Google links and bad coordinates", async () => {
    const a = await makeMember(db);
    const b = await makeMember(db);
    const { conv } = await matchAndChat(a, b);
    const elsewhere = randomUUID();
    await expect(send(a, conv, "image", "📷 Photo", { path: `${elsewhere}/${randomUUID()}.jpg` })).rejects.toThrow(/messages_attachment_valid/);
    await expect(send(a, conv, "location", "📍 Free prize", { name: "Prize", url: "https://evil.example.com/maps" })).rejects.toThrow(/messages_attachment_valid/);
    await expect(send(a, conv, "location", "📍 Nowhere", { name: "Nowhere", lat: 123, lng: 0 })).rejects.toThrow(/messages_attachment_valid/);
    await expect(send(a, conv, "text", "hello", { path: "x" })).rejects.toThrow(/messages_attachment_valid/);
  });
});
