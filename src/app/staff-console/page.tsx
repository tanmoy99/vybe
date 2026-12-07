import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Activity, Camera, Flag, Search, Sparkles, UserPlus, Users } from "lucide-react";
import { ThemeQuickToggle } from "@/components/vybe/theme";
import {
  FEATURE_LABELS,
  MEMBERS_PAGE,
  SAFETY_FEATURES,
  getAdminMembers,
  getAdminOverview,
  getAdminReports,
  isAdmin,
  type AdminOverview,
} from "@/lib/admin";
import { formatLocal } from "@/lib/time";
import { cn } from "@/lib/utils";
import { BarList, DayBars } from "./charts";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage({ searchParams }: PageProps<"/staff-console">) {
  return (
    <div className="min-h-dvh">
      <Suspense fallback={<div className="mx-auto mt-10 h-96 max-w-6xl animate-pulse rounded-3xl bg-ink/5" aria-label="Loading" />}>
        <Console searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Console({ searchParams }: { searchParams: PageProps<"/staff-console">["searchParams"] }) {
  // Anyone who isn't an admin gets the ordinary "page not found": nothing says a console exists.
  if (!(await isAdmin())) notFound();

  const sp = await searchParams;
  const search = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const page = Math.max(0, Math.min(1000, Number.parseInt(typeof sp.page === "string" ? sp.page : "0", 10) || 0));
  const [o, members, reports] = await Promise.all([getAdminOverview(), getAdminMembers(search, page), getAdminReports()]);
  const t = o.totals;

  const usage = o.features.filter((f) => !SAFETY_FEATURES.has(f.key));
  const top = [...usage].sort((a, b) => b.d30 - a.d30 || b.total - a.total)[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-10">
      <header className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-violet uppercase">VYBE · Admin</p>
          <h1 className="text-3xl font-semibold">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Updated {formatLocal(new Date(), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} Sydney
            time. Message and post contents are never shown here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/home" className="rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-ink/5 hover:text-foreground">
            Back to app
          </Link>
          <ThemeQuickToggle />
        </div>
      </header>

      {/* Headline numbers */}
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={Users} label="Members" value={t.members} sub={`${t.onboarded} finished sign-up`} />
        <Stat icon={UserPlus} label="New members" value={t.new_7d} sub={`${t.new_today} today · ${t.new_30d} in 30 days`} unit="last 7 days" />
        <Stat icon={Activity} label="Signed in" value={t.seen_7d} sub={`${t.seen_today} today · ${t.seen_30d} in 30 days`} unit="last 7 days" />
        <Stat
          icon={Sparkles}
          label="Most used feature"
          text={top ? FEATURE_LABELS[top.key] ?? top.key : "Nothing yet"}
          sub={top ? `${top.d30.toLocaleString()} in 30 days · ${top.people} people` : "No activity yet"}
        />
        <Stat icon={Activity} label="Did something" value={t.active_7d} sub="posted, chatted, joined… in 7 days" unit="last 7 days" />
        <Stat icon={Camera} label="Have a photo" value={t.with_photo} sub={`${t.with_avatar} made an avatar`} />
        <Stat icon={Users} label="Upcoming plans" value={t.upcoming_plans} sub={`${t.communities} communities`} />
        <Stat
          icon={Flag}
          label="Open reports"
          value={t.open_reports}
          sub={t.restricted ? `${t.restricted} accounts restricted` : "No restricted accounts"}
          alert={t.open_reports > 0}
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="New members per day" sub="Last 30 days">
          <DayBars days={o.days.map((d) => ({ day: d.day, value: d.signups }))} unit="new member" />
        </Card>
        <Card title="Active members per day" sub="Members who did something in the app, last 30 days">
          <DayBars days={o.days.map((d) => ({ day: d.day, value: d.active }))} unit="active member" />
        </Card>
      </div>

      <Card title="Feature usage" sub="Sorted by the last 30 days. “People” is how many different members have ever used it." className="mt-6">
        <FeatureTable features={o.features} />
      </Card>

      <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card title="Looking for">
          <BarList items={entries(o.intent, INTENT_LABELS)} total={t.members} />
        </Card>
        <Card title="Age">
          <BarList items={["18–24", "25–34", "35–44", "45+"].map((k) => ({ name: k, n: o.ages[k] ?? 0 }))} total={t.members} />
        </Card>
        <Card title="Gender">
          <BarList items={entries(o.gender, GENDER_LABELS)} total={t.members} />
        </Card>
        <Card title="Areas">
          <BarList items={o.regions} total={t.members} />
        </Card>
        <Card title="Top interests">
          <BarList items={o.interests} total={t.members} />
        </Card>
        <Card title="Biggest communities">
          <BarList items={o.communities_top} total={t.members} />
        </Card>
      </div>

      <Members rows={members.rows} total={members.total} search={search} page={page} />

      <Card title="Reports" sub="Most recent first; open ones at the top." className="mt-6">
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reports. 🎉</p>
        ) : (
          <ul className="divide-y divide-ink/8">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3 text-sm">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs",
                    r.status === "open" || r.status === "reviewing" ? "bg-destructive/15 text-destructive" : "bg-ink/5 text-muted-foreground",
                  )}
                >
                  {r.status}
                </span>
                <span className="font-medium">{r.reason.replaceAll("_", " ")}</span>
                <span className="text-muted-foreground">
                  {r.target_type} · {r.reporter ?? "someone"} reported {r.reported ?? "a member"} · {fmtDate(r.created_at)}
                </span>
                {r.details && <p className="w-full text-muted-foreground">“{r.details}”</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

const INTENT_LABELS: Record<string, string> = {
  friendship: "Friends",
  dating: "Dating",
  both: "Friends & dating",
  communities: "Communities only",
  "not set": "Not set",
};
const GENDER_LABELS: Record<string, string> = { woman: "Women", man: "Men", non_binary: "Non-binary", other: "Other", "not set": "Not said" };

function entries(rec: Record<string, number>, labels: Record<string, string>) {
  return Object.entries(rec)
    .map(([k, n]) => ({ name: labels[k] ?? k, n }))
    .sort((a, b) => b.n - a.n);
}

function fmtDate(iso: string | null) {
  return iso ? formatLocal(iso, { day: "numeric", month: "short", year: "2-digit", hour: "numeric", minute: "2-digit" }) : "—";
}

function ago(iso: string | null) {
  if (!iso) return "Never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 31 ? `${d} d ago` : formatLocal(iso, { day: "numeric", month: "short" });
}

function Stat({
  icon: Icon,
  label,
  value,
  text,
  sub,
  unit,
  alert,
}: {
  icon: typeof Users;
  label: string;
  value?: number;
  text?: string;
  sub: string;
  unit?: string;
  alert?: boolean;
}) {
  return (
    <div className={cn("rounded-3xl border border-ink/8 bg-card p-4", alert && "border-destructive/40")}>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" aria-hidden="true" /> {label}
        {unit && <span className="sr-only">({unit})</span>}
      </p>
      {text ? (
        <p className="mt-2 text-lg leading-tight font-semibold">{text}</p>
      ) : (
        <p className={cn("mt-1 text-3xl font-semibold tabular-nums", alert && "text-destructive")}>{(value ?? 0).toLocaleString()}</p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function Card({ title, sub, className, children }: { title: string; sub?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-3xl border border-ink/8 bg-card p-5", className)} aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function FeatureTable({ features }: { features: AdminOverview["features"] }) {
  const all = Object.keys(FEATURE_LABELS).map(
    (key) => features.find((f) => f.key === key) ?? { key, total: 0, d30: 0, d7: 0, people: 0 },
  );
  all.sort((a, b) => b.d30 - a.d30 || b.total - a.total);
  const max = Math.max(1, ...all.map((f) => f.d30));
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="pb-2 font-normal">Feature</th>
            <th className="w-[38%] pb-2 font-normal">
              <span className="sr-only">Bar: </span>Last 30 days
            </th>
            <th className="pb-2 text-right font-normal">7 days</th>
            <th className="pb-2 text-right font-normal">All time</th>
            <th className="pb-2 text-right font-normal">People</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/6">
          {all.map((f) => (
            <tr key={f.key} className={cn(SAFETY_FEATURES.has(f.key) && "text-muted-foreground")}>
              <td className="py-2 pr-3">{FEATURE_LABELS[f.key] ?? f.key}</td>
              <td className="py-2 pr-3">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/5" aria-hidden="true">
                    <div className="h-full rounded-full bg-violet" style={{ width: `${(f.d30 / max) * 100}%` }} />
                  </div>
                  <span className="w-12 text-right tabular-nums">{f.d30.toLocaleString()}</span>
                </div>
              </td>
              <td className="py-2 text-right tabular-nums">{f.d7.toLocaleString()}</td>
              <td className="py-2 text-right tabular-nums">{f.total.toLocaleString()}</td>
              <td className="py-2 text-right tabular-nums">{f.people.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type MemberRow = Awaited<ReturnType<typeof getAdminMembers>>["rows"][number];

function Members({ rows, total, search, page }: { rows: MemberRow[]; total: number; search: string; page: number }) {
  const pages = Math.max(1, Math.ceil(total / MEMBERS_PAGE));
  const href = (p: number) => `?${new URLSearchParams({ ...(search ? { q: search } : {}), ...(p ? { page: String(p) } : {}) })}`;
  return (
    <Card title="Members" sub={`${total.toLocaleString()} ${search ? "found" : "in total"}, newest first.`} className="mt-6">
      {/* A plain GET form: it keeps the current (secret) URL and only changes ?q= */}
      <form className="mb-4 flex max-w-md items-center gap-2" role="search">
        <label className="relative flex-1">
          <span className="sr-only">Search members by nickname or email</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            name="q"
            defaultValue={search}
            placeholder="Nickname or email"
            className="h-10 w-full rounded-full border border-ink/12 bg-background pr-3 pl-9 text-sm outline-none focus:border-violet"
          />
        </label>
        <button className="h-10 rounded-full bg-violet px-4 text-sm font-medium text-white">Search</button>
        {search && (
          <Link href="?" className="text-sm text-muted-foreground hover:text-foreground">
            Clear
          </Link>
        )}
      </form>

      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[960px] text-sm">
          <thead>
            <tr className="text-left text-xs whitespace-nowrap text-muted-foreground">
              <th className="pb-2 font-normal">Member</th>
              <th className="pb-2 font-normal">Joined</th>
              <th className="pb-2 font-normal">Last seen</th>
              <th className="pb-2 font-normal">Area</th>
              <th className="pb-2 font-normal">Age</th>
              <th className="pb-2 font-normal">Looking for</th>
              <th className="pb-2 text-right font-normal">Interests</th>
              <th className="pb-2 text-right font-normal">Photos</th>
              <th className="pb-2 text-right font-normal">Connections</th>
              <th className="pb-2 text-right font-normal">Plans</th>
              <th className="pb-2 text-right font-normal">Messages</th>
              <th className="pb-2 font-normal">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/6">
            {rows.map((m) => (
              <tr key={m.id} className="align-top">
                <td className="py-2.5 pr-3">
                  <p className="font-medium">
                    {m.nickname ?? <span className="text-muted-foreground italic">no nickname yet</span>}
                    {m.is_admin && <span className="ml-1.5 rounded-full bg-violet/15 px-1.5 py-0.5 text-[10px] text-violet">admin</span>}
                  </p>
                  <p className="text-xs break-all text-muted-foreground">{m.email}</p>
                </td>
                <td className="py-2.5 pr-3 whitespace-nowrap">{fmtDate(m.joined_at)}</td>
                <td className="py-2.5 pr-3 whitespace-nowrap">{ago(m.last_seen)}</td>
                <td className="py-2.5 pr-3">{m.area ?? "—"}</td>
                <td className="py-2.5 pr-3 tabular-nums">{m.age}</td>
                <td className="py-2.5 pr-3">{m.intent ? INTENT_LABELS[m.intent] ?? m.intent : "—"}</td>
                <td className="py-2.5 text-right tabular-nums">{m.interests}</td>
                <td className="py-2.5 text-right tabular-nums">{m.photos}</td>
                <td className="py-2.5 text-right tabular-nums">{m.connections}</td>
                <td className="py-2.5 text-right tabular-nums">{m.plans}</td>
                <td className="py-2.5 text-right tabular-nums">{m.messages}</td>
                <td className="py-2.5 pl-3">
                  {!m.onboarded ? (
                    <span className="text-xs text-muted-foreground">Signing up</span>
                  ) : m.status === "active" ? (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400">Active</span>
                  ) : (
                    <span className="text-xs text-destructive">{m.status}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No members match “{search}”.</p>}
      </div>

      {pages > 1 && (
        <nav aria-label="Member pages" className="mt-4 flex items-center justify-between text-sm">
          {page > 0 ? <Link href={href(page - 1)} className="text-violet hover:underline">← Newer</Link> : <span />}
          <span className="text-muted-foreground">
            Page {page + 1} of {pages}
          </span>
          {page + 1 < pages ? <Link href={href(page + 1)} className="text-violet hover:underline">Older →</Link> : <span />}
        </nav>
      )}
    </Card>
  );
}
