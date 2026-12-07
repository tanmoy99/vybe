import Link from "next/link";
import { ChevronRight, MapPin, Plus, Sparkles, Users } from "lucide-react";
import { AvatarOrb } from "@/components/vybe/avatar-orb";
import { PersonAvatar } from "@/components/vybe/person-avatar";
import type { Candidate } from "@/lib/discovery";
import { hueFor } from "@/lib/person-hue";
import { planKind } from "@/lib/plan-kinds";
import { daysFromToday, formatLocal, localHour } from "@/lib/time";
import type { PlanItem } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** "Tonight", "Tomorrow", "Sat", "in 9 days": how soon a plan is, at a glance. */
export function whenLabel(iso: string, now = new Date()) {
  const diff = daysFromToday(iso, now);
  if (diff <= 0) return localHour(iso) >= 17 ? "Tonight" : "Today";
  if (diff === 1) return "Tomorrow";
  if (diff < 7) return formatLocal(iso, { weekday: "short" });
  return `in ${diff} days`;
}

/** Instagram-style "stories": upcoming plans as rings. The first bubble starts a new plan. */
export function StoriesRail({ plans }: { plans: PlanItem[] }) {
  return (
    <nav aria-label="Happening soon" className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ul className="flex gap-4">
        <li>
          <Link href="/plans/new" className="flex w-[72px] flex-col items-center gap-1.5 text-center">
            <span className="relative flex size-[68px] items-center justify-center rounded-full border-2 border-dashed border-ink/20 bg-ink/[0.03] text-3xl">
              🗓️
              <span className="absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full border-2 border-background bg-violet text-background">
                <Plus className="size-3.5" strokeWidth={3} aria-hidden="true" />
              </span>
            </span>
            <span className="w-full truncate text-xs">Your plan</span>
          </Link>
        </li>
        {plans.map((p) => {
          const kind = planKind(p.kind);
          const joined = p.isHost || p.myStatus === "in";
          return (
            <li key={p.id}>
              <Link href={`/plans/${p.id}`} className="group flex w-[72px] flex-col items-center gap-1.5 text-center">
                <span
                  className={cn(
                    "rounded-full p-[3px] transition-transform group-active:scale-95",
                    joined ? "bg-ink/20" : "bg-gradient-to-tr from-amber-400 via-blush to-violet",
                  )}
                >
                  <span className={cn("flex size-[62px] items-center justify-center rounded-full border-2 border-background bg-gradient-to-br text-3xl", kind.gradient)}>
                    {kind.emoji}
                  </span>
                </span>
                <span className="w-full truncate text-xs">{whenLabel(p.startsAt)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** A plan presented like a post: who, a big visual, and one clear action. */
export function PlanPost({ plan }: { plan: PlanItem }) {
  const kind = planKind(plan.kind);
  const seats = plan.crewSize - plan.crewCount;
  const status = plan.isHost ? "You're hosting" : plan.myStatus === "in" ? "You're in 🎉" : plan.myStatus === "requested" ? "Request sent" : null;
  return (
    <article className="overflow-hidden rounded-3xl border border-ink/8 bg-ink/[0.02]">
      <header className="flex items-center gap-3 px-4 py-3">
        <AvatarOrb hue={hueFor(plan.hostNickname)} className="size-9" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold">{plan.isHost ? "You" : plan.hostNickname}</p>
          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPin className="size-3" aria-hidden="true" /> {plan.areaLabel}
          </p>
        </div>
        <span className="rounded-full bg-ink/5 px-2.5 py-1 text-xs">{kind.label}</span>
      </header>

      <Link href={`/plans/${plan.id}`} className={cn("relative block bg-gradient-to-br px-5 pt-10 pb-5", kind.gradient)}>
        <span className="pointer-events-none absolute -top-3 right-2 text-[110px] leading-none opacity-30 select-none" aria-hidden="true">
          {kind.emoji}
        </span>
        <p className="text-xs font-semibold tracking-wider uppercase opacity-90">
          {whenLabel(plan.startsAt)} · {formatLocal(plan.startsAt, { hour: "numeric", minute: "2-digit" })}
        </p>
        <h3 className="relative mt-1 font-heading text-2xl leading-tight font-semibold">{plan.title}</h3>
        {plan.pitch && <p className="relative mt-2 line-clamp-2 text-sm text-foreground/85">{plan.pitch}</p>}
      </Link>

      <footer className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1 text-sm">
          <p className="flex items-center gap-1.5">
            <Users className="size-4 text-muted-foreground" aria-hidden="true" />
            <span>
              <strong>{plan.crewCount}</strong> going · {seats > 0 ? `${seats} spot${seats === 1 ? "" : "s"} left` : "crew full"}
            </span>
          </p>
          {plan.sharedWithHost > 0 && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-violet">
              <Sparkles className="size-3.5" aria-hidden="true" /> You and {plan.hostNickname} share {plan.sharedWithHost} interest
              {plan.sharedWithHost === 1 ? "" : "s"}
            </p>
          )}
        </div>
        {status ? (
          <Link href={`/plans/${plan.id}`} className="shrink-0 rounded-full bg-ink/10 px-4 py-2 text-sm font-medium">
            {status}
          </Link>
        ) : (
          <Link
            href={`/plans/${plan.id}`}
            className="shrink-0 rounded-full bg-gradient-to-r from-violet to-blush px-4 py-2 text-sm font-semibold text-background transition-transform active:scale-95"
          >
            {seats > 0 ? "I'm in" : "View"}
          </Link>
        )}
      </footer>
    </article>
  );
}

/** "Suggested for you": a swipeable row of people on your wavelength. */
export function PeopleRow({ people }: { people: Candidate[] }) {
  return (
    <section aria-labelledby="people-h" className="rounded-3xl border border-ink/8 bg-ink/[0.02] py-4">
      <div className="flex items-center justify-between px-4">
        <h2 id="people-h" className="font-heading font-semibold">
          People on your wavelength
        </h2>
        <Link href="/radar" className="flex items-center text-sm text-violet hover:underline">
          See all <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="mt-3 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {people.map((p) => (
          <li key={p.id} className="w-40 shrink-0">
            <Link href="/radar" className="flex h-full flex-col items-center rounded-2xl border border-ink/10 bg-ink/[0.03] p-4 text-center transition-colors hover:border-violet/40">
              <PersonAvatar id={p.id} face={p.face} className="size-16" />
              <p className="mt-2 w-full truncate font-semibold">{p.nickname}</p>
              <p className="text-xs text-muted-foreground">
                {p.age}
                {p.areaLabel ? ` · ${p.areaLabel}` : ""}
              </p>
              <p className="mt-2 line-clamp-2 text-xs text-violet">
                {p.shared.length > 0 ? `Both into ${p.shared.slice(0, 2).map((s) => s.name).join(" & ")}` : (p.reasons[0] ?? "On your wavelength")}
              </p>
              <span className="mt-auto pt-3 text-xs font-medium">Say hi →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A friendly next step when something's missing, e.g. no home area yet. */
export function Nudge({ emoji, title, body, href, cta }: { emoji: string; title: string; body: string; href: string; cta: string }) {
  return (
    <Link href={href} className="flex items-center gap-4 rounded-3xl border border-violet/30 bg-violet/10 p-4 transition-colors hover:bg-violet/15">
      <span className="text-3xl" aria-hidden="true">
        {emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{body}</span>
      </span>
      <span className="shrink-0 text-sm font-medium text-violet">{cta}</span>
    </Link>
  );
}
