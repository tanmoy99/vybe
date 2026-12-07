import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { PLAN_KINDS } from "@/lib/plan-kinds";
import { getPlans } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { PlanCard } from "./plan-card";

export const metadata: Metadata = { title: "Plans" };

export default function PlansPage({ searchParams }: PageProps<"/plans">) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium tracking-[0.2em] text-violet uppercase">Plans</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">What are we doing this week?</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Road trips, hikes, game nights, food crawls. Join a crew or start your own. The best way to meet people is to do
            something together.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/plans/new">
            <Plus aria-hidden="true" /> Start a plan
          </Link>
        </Button>
      </div>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-white/5" aria-label="Loading plans" />}>
        <Plans searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const VALID = new Set<string>(PLAN_KINDS.map((k) => k.id));

async function Plans({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const profile = await requireOnboardedProfile();
  const sp = await searchParams;
  const welcome = sp.welcome === "1";
  const kind = typeof sp.kind === "string" && VALID.has(sp.kind) ? sp.kind : undefined;
  const mine = sp.view === "mine";
  const plans = await getPlans({ kind: mine ? undefined : kind, mine });

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors",
      active ? "border-violet/60 bg-violet/15 text-foreground" : "border-white/10 text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="mt-8">
      {welcome && (
        <section className="mb-6 rounded-3xl border border-violet/40 bg-gradient-to-br from-violet/20 to-blush/10 p-5" aria-labelledby="welcome-h">
          <h2 id="welcome-h" className="font-heading text-xl font-semibold">
            You&apos;re in, {profile.nickname}! 🎉
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Here&apos;s what people are up to. Tap a plan to ask to join, or start your own. Want to see who&apos;s nearby?{" "}
            <Link href="/radar" className="text-violet hover:underline">
              Set your area to unlock Radar →
            </Link>
          </p>
        </section>
      )}
      <nav aria-label="Filter plans" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        <Link href="/plans" className={chip(!kind && !mine)} aria-current={!kind && !mine ? "page" : undefined}>
          All
        </Link>
        <Link href="/plans?view=mine" className={chip(mine)} aria-current={mine ? "page" : undefined}>
          My plans
        </Link>
        {PLAN_KINDS.map(({ id, label, icon: Icon }) => (
          <Link key={id} href={`/plans?kind=${id}`} className={chip(kind === id && !mine)} aria-current={kind === id && !mine ? "page" : undefined}>
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>

      {plans.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-heading text-lg font-semibold">
            {mine ? "You're not in any plans yet." : "No plans here yet. Be the first!"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Got a drive, a trail or a restaurant you&apos;ve been meaning to try? Post it and let people who are into the same
            things ask to come along.
          </p>
          <Button asChild className="mt-5">
            <Link href={kind ? `/plans/new?kind=${kind}` : "/plans/new"}>
              <Plus aria-hidden="true" /> Start a plan
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 lg:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id}>
              <PlanCard plan={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
