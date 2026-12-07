import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, Users } from "lucide-react";
import { DiscoverTabs } from "@/components/vybe/discover-tabs";
import { Button } from "@/components/ui/button";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { listCommunities } from "@/lib/communities";
import { HUE_CHIP, HUE_DOT } from "@/lib/hue";
import { getCategories, getMyDna } from "@/lib/interests";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Worlds" };

export default function WorldsPage() {
  return (
    <div>
      <DiscoverTabs active="communities" />
      <p className="text-sm font-medium tracking-[0.2em] text-violet uppercase">Worlds</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Taste Galaxy</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Step into a world to meet people who share your specific tastes, or join a community circle.
      </p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-white/5" aria-label="Loading" />}>
        <Worlds />
      </Suspense>
    </div>
  );
}

// Deterministic "floating island" layout: offsets and sizes vary but never overlap the grid.
const DRIFT = ["sm:translate-y-3", "sm:-translate-y-2", "sm:translate-y-6", "sm:translate-y-0", "sm:-translate-y-4", "sm:translate-y-2"];

async function Worlds() {
  const profile = await requireOnboardedProfile();
  const [categories, dna, communities] = await Promise.all([getCategories(), getMyDna(profile.id), listCommunities(profile.id)]);
  const mine = new Map(dna.map((s) => [s.category.id, s.items.length]));

  return (
    <div className="mt-8 space-y-14">
      <section aria-labelledby="galaxy-h">
        <h2 id="galaxy-h" className="sr-only">
          Interest worlds
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c, i) => {
            const count = mine.get(c.id) ?? 0;
            return (
              <li key={c.id} className={cn("transition-transform", DRIFT[i % DRIFT.length])}>
                <Link
                  href={`/worlds/${c.slug}`}
                  className="group flex flex-col items-center gap-3 rounded-3xl p-4 text-center transition-colors hover:bg-white/[0.03]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative grid place-items-center rounded-full transition-transform group-hover:scale-105",
                      count > 0 ? "size-24" : "size-20 opacity-70",
                    )}
                  >
                    <span className={cn("absolute inset-0 rounded-full opacity-25 blur-xl", HUE_DOT[c.hue])} />
                    <span
                      className={cn("relative size-full rounded-full border", HUE_CHIP[c.hue])}
                      style={{ backgroundImage: `radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.35), transparent 55%)` }}
                    />
                    <span className="absolute inset-[-10%] rounded-full border border-white/10 [transform:rotateX(70deg)]" />
                  </span>
                  <span>
                    <span className="block font-heading font-semibold">{c.world_name}</span>
                    <span className="block text-xs text-muted-foreground">{count > 0 ? `${count} of your interests` : "Not in your DNA yet"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="communities" aria-labelledby="communities-h" className="scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="communities-h" className="text-2xl font-semibold">
              Communities
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Voluntary circles, open to everyone who respects them.</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/events">
              <CalendarDays aria-hidden="true" /> Upcoming events
            </Link>
          </Button>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {communities.map((c) => (
            <li key={c.id}>
              <Link href={`/communities/${c.slug}`} className="glass flex h-full gap-4 rounded-3xl p-5 transition-colors hover:border-violet/40">
                <span className={cn("mt-1 size-3 shrink-0 rounded-full", HUE_DOT[c.hue])} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-heading text-lg font-semibold">{c.name}</span>
                    {c.joined && <span className="rounded-full bg-violet/15 px-2 py-0.5 text-xs text-violet">Joined</span>}
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">{c.tagline}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="size-3.5" aria-hidden="true" />
                    {c.memberCount === 0 ? "Be one of the first members" : `${c.memberCount} member${c.memberCount === 1 ? "" : "s"}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
