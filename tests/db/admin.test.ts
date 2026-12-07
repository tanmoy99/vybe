import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, type Db } from "./harness";
import { makeMember, seedTestGeography } from "./members";

let db: Db;
let admin: string;
let member: string;

beforeAll(async () => {
  db = await createDb();
  await seedTestGeography(db);
  admin = await makeMember(db);
  member = await makeMember(db);
  await db.query("insert into public.user_roles (user_id, role) values ($1, 'admin')", [admin]);
  await db.query("update auth.users set last_sign_in_at = now() where id = $1", [member]);
});

const q = <T = Record<string, unknown>>(uid: string, sql: string, params: unknown[] = []) =>
  as(db, "authenticated", uid, async (tx) => (await tx.query<T>(sql, params)).rows);

describe("admin console", () => {
  it("refuses every admin function to members without the admin role", async () => {
    for (const sql of [
      "select public.admin_overview()",
      "select * from public.admin_members()",
      "select * from public.admin_reports()",
    ]) {
      await expect(q(member, sql)).rejects.toThrow(/VYBE_NOT_ALLOWED/);
    }
  });

  it("keeps the raw helpers out of reach, even for admins", async () => {
    await expect(q(admin, "select * from public.admin_activity()")).rejects.toThrow(/permission denied/);
    await expect(q(admin, "select * from public.admin_last_seen()")).rejects.toThrow(/permission denied/);
  });

  it("gives admins totals, 30 days of history and feature usage", async () => {
    await q(member, "select public.add_profile_photo($1, 'public', 800, 1000)", [`${member}/${crypto.randomUUID()}.jpg`]);
    const [{ admin_overview: o }] = await q<{ admin_overview: Record<string, unknown> }>(admin, "select public.admin_overview()");
    const totals = o.totals as Record<string, number>;
    expect(totals.members).toBeGreaterThanOrEqual(2);
    expect(totals.new_today).toBeGreaterThanOrEqual(2);
    expect(totals.seen_today).toBeGreaterThanOrEqual(1);
    expect(totals.with_photo).toBe(1);
    expect(o.days as unknown[]).toHaveLength(30);
    const features = o.features as { key: string; total: number; people: number }[];
    expect(features.find((f) => f.key === "photos_uploaded")).toMatchObject({ total: 1, people: 1 });
    expect(features.find((f) => f.key === "interests_added")?.total).toBeGreaterThan(0);
  });

  it("lists members with their email and activity, newest first, and searches", async () => {
    const rows = await q<{ id: string; email: string; total: string; is_admin: boolean; last_seen: string | null }>(
      admin,
      "select * from public.admin_members()",
    );
    expect(rows[0].id).toBe(member);
    expect(rows.find((r) => r.id === admin)?.is_admin).toBe(true);
    expect(rows.find((r) => r.id === member)?.last_seen).not.toBeNull();
    expect(Number(rows[0].total)).toBe(rows.length);

    const email = rows.find((r) => r.id === member)!.email;
    const found = await q<{ id: string }>(admin, "select id from public.admin_members($1)", [email.slice(0, 12)]);
    expect(found.map((r) => r.id)).toEqual([member]);
  });
});
