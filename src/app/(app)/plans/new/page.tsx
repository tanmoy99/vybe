import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { PLAN_KINDS, type PlanKind } from "@/lib/plan-kinds";
import { PlanComposer } from "./plan-composer";

export const metadata: Metadata = { title: "Start a plan" };

export default function NewPlanPage({ searchParams }: PageProps<"/plans/new">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/plans" className="text-sm text-muted-foreground hover:text-foreground">
        ← Plans
      </Link>
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Start a plan</h1>
      <p className="mt-2 text-muted-foreground">
        Say what you want to do. People ask to join with a short note, and you choose your crew.
      </p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-white/5" aria-label="Loading" />}>
        <Composer searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Composer({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireOnboardedProfile();
  const { kind } = await searchParams;
  const initial = PLAN_KINDS.find((k) => k.id === kind)?.id as PlanKind | undefined;
  return <PlanComposer initialKind={initial ?? "road_trip"} />;
}
