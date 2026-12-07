import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Crown, MapPin, Sparkles, Users } from "lucide-react";
import { PersonAvatar } from "@/components/vybe/person-avatar";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { getFaces } from "@/lib/faces";
import { planKind } from "@/lib/plan-kinds";
import { getPlan, getPlanMessages, getPlanPeople } from "@/lib/plans";
import { formatPlanTime } from "../plan-card";
import { CrewChat } from "./crew-chat";
import { HostControls, JoinPanel, RequestList } from "./plan-actions";

export const metadata: Metadata = { title: "Plan" };

export default function PlanPage({ params }: PageProps<"/plans/[id]">) {
  return (
    <div>
      <Link href="/plans" className="text-sm text-muted-foreground hover:text-foreground">
        ← Plans
      </Link>
      <Suspense fallback={<div className="mt-4 h-96 animate-pulse rounded-3xl bg-ink/5" aria-label="Loading plan" />}>
        <Plan params={params} />
      </Suspense>
    </div>
  );
}

async function Plan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const profile = await requireOnboardedProfile();
  const plan = await getPlan(id);
  if (!plan) notFound();

  const inCrew = plan.myStatus === "in";
  const [people, messages] = inCrew ? await Promise.all([getPlanPeople(id), getPlanMessages(id)]) : [[], []];
  const faces = await getFaces(people.map((p) => p.userId));
  const crew = people.filter((p) => p.status === "in");
  const requests = people.filter((p) => p.status === "requested");
  const kind = planKind(plan.kind);
  const Icon = kind.icon;
  const past = new Date(plan.startsAt) < new Date();

  return (
    <div className="mt-4 grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-6">
        <article className="glass rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-violet/15 text-violet">
              <Icon className="size-6" aria-hidden="true" />
            </div>
            <span className="text-xs tracking-wider text-muted-foreground uppercase">{kind.label}</span>
            {plan.cancelled && <span className="rounded-full bg-destructive/20 px-2 py-0.5 text-xs text-destructive">Cancelled</span>}
          </div>
          <h1 className="mt-4 text-3xl font-semibold">{plan.title}</h1>
          <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CalendarDays className="size-4" aria-hidden="true" /> {formatPlanTime(plan.startsAt)}
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-4" aria-hidden="true" /> {plan.areaLabel}
            </li>
            <li className="flex items-center gap-2">
              <Users className="size-4" aria-hidden="true" /> {plan.crewCount} of {plan.crewSize} in the crew
            </li>
          </ul>
          {plan.pitch && <p className="mt-5 whitespace-pre-wrap">{plan.pitch}</p>}
          {plan.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Vibe tags">
              {plan.tags.map((t) => (
                <li key={t} className="rounded-full border border-ink/10 bg-ink/5 px-2.5 py-0.5 text-xs">
                  {t}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 text-sm text-muted-foreground">
            Hosted by <span className="text-foreground">{plan.isHost ? "you" : plan.hostNickname}</span>
            {plan.sharedWithHost > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-violet">
                <Sparkles className="size-3.5" aria-hidden="true" />
                You share {plan.sharedWithHost} interest{plan.sharedWithHost === 1 ? "" : "s"}
              </span>
            )}
          </p>

          {!plan.cancelled && !past && (
            <div className="mt-6 border-t border-ink/5 pt-5">
              {plan.isHost ? (
                <HostControls planId={plan.id} />
              ) : (
                <JoinPanel planId={plan.id} status={plan.myStatus} full={plan.crewCount >= plan.crewSize} />
              )}
            </div>
          )}
        </article>

        {plan.isHost && !plan.cancelled && <RequestList planId={plan.id} requests={requests} faces={faces} full={plan.crewCount >= plan.crewSize} />}

        {inCrew && (
          <section aria-labelledby="crew-h" className="glass rounded-3xl p-6">
            <h2 id="crew-h" className="font-heading text-lg font-semibold">
              The crew
            </h2>
            <ul className="mt-4 space-y-3">
              {crew.map((p) => (
                <li key={p.userId} className="flex items-center gap-3">
                  <PersonAvatar id={p.userId} face={faces[p.userId]} className="size-9" />
                  <span>
                    {p.userId === profile.id ? "You" : p.nickname}
                    {p.isHost && <Crown className="ml-1.5 inline size-3.5 text-violet" aria-label="Host" />}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {inCrew ? (
        <CrewChat
          planId={plan.id}
          me={profile.id}
          names={Object.fromEntries(crew.map((p) => [p.userId, p.nickname]))}
          initialMessages={messages}
          closed={plan.cancelled}
        />
      ) : (
        <aside className="rounded-3xl border border-dashed border-ink/15 p-8 text-center text-sm text-muted-foreground">
          <p className="font-heading text-base font-semibold text-foreground">The crew chat unlocks when you&apos;re in.</p>
          <p className="mx-auto mt-2 max-w-sm">
            Who&apos;s going and the exact meeting point stay private to the crew. Ask to join with a note about why you&apos;d be
            good company.
          </p>
        </aside>
      )}
    </div>
  );
}
