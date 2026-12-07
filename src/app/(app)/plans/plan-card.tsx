import Link from "next/link";
import { CalendarDays, MapPin, Sparkles, Users } from "lucide-react";
import type { PlanItem } from "@/lib/plans";
import { planKind } from "@/lib/plan-kinds";
import { formatLocal } from "@/lib/time";
import { cn } from "@/lib/utils";

const STATUS_LABEL = { in: "You're in", requested: "Requested", declined: null, left: null } as const;

export function formatPlanTime(iso: string) {
  return formatLocal(iso, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function PlanCard({ plan }: { plan: PlanItem }) {
  const kind = planKind(plan.kind);
  const Icon = kind.icon;
  const seatsLeft = plan.crewSize - plan.crewCount;
  const status = plan.isHost ? "Hosting" : plan.myStatus ? STATUS_LABEL[plan.myStatus] : null;

  return (
    <Link
      href={`/plans/${plan.id}`}
      className="glass group block rounded-3xl p-5 transition-colors hover:border-violet/40 focus-visible:border-violet/60"
    >
      <div className="flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-violet/15 text-violet">
          <Icon className="size-6" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs tracking-wider text-muted-foreground uppercase">{kind.label}</span>
            {status && <span className="rounded-full bg-violet/20 px-2 py-0.5 text-xs text-violet">{status}</span>}
            {plan.cancelled && <span className="rounded-full bg-destructive/20 px-2 py-0.5 text-xs text-destructive">Cancelled</span>}
          </div>
          <h3 className="mt-1 font-heading text-lg leading-snug font-semibold group-hover:text-violet">{plan.title}</h3>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {formatPlanTime(plan.startsAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              {plan.areaLabel}
            </span>
            <span className={cn("inline-flex items-center gap-1", seatsLeft === 0 && "text-blush")}>
              <Users className="size-3.5" aria-hidden="true" />
              {seatsLeft === 0 ? "Crew full" : `${seatsLeft} spot${seatsLeft === 1 ? "" : "s"} left`}
            </span>
          </p>
          {plan.pitch && <p className="mt-2 line-clamp-2 text-sm">{plan.pitch}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {plan.tags.map((t) => (
              <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs">
                {t}
              </span>
            ))}
            <span className="ml-auto text-xs text-muted-foreground">
              Hosted by {plan.isHost ? "you" : plan.hostNickname}
              {plan.sharedWithHost > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 text-violet">
                  <Sparkles className="size-3" aria-hidden="true" />
                  {plan.sharedWithHost} shared interest{plan.sharedWithHost === 1 ? "" : "s"}
                </span>
              )}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
