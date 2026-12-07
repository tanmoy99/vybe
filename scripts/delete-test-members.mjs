#!/usr/bin/env node
/**
 * Deletes the test members seeded for manual testing: every auth user whose email is
 * tester.<name>@example.com. Their profiles, interests, plans, posts, requests and messages
 * are removed by the database's ON DELETE CASCADE rules. Run this before a public launch.
 *
 * Usage: SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/delete-test-members.mjs [--dry-run]
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
  process.exit(1);
}
const dryRun = process.argv.includes("--dry-run");
const supabase = createClient(url, key, { auth: { persistSession: false } });

const testers = [];
for (let page = 1; ; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw error;
  testers.push(...data.users.filter((u) => /^tester\.[a-z]+@example\.com$/i.test(u.email ?? "")));
  if (data.users.length < 1000) break;
}

console.log(`${testers.length} test member(s): ${testers.map((u) => u.email).join(", ") || "none"}`);
if (dryRun || testers.length === 0) process.exit(0);
for (const u of testers) {
  const { error } = await supabase.auth.admin.deleteUser(u.id);
  if (error) throw new Error(`Couldn't delete ${u.email}: ${error.message}`);
  console.log(`  deleted ${u.email}`);
}
console.log("Done.");
