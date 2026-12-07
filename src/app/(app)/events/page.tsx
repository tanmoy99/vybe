import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { getEvents, listCommunities } from "@/lib/communities";
import { EventCard } from "../communities/[slug]/events";

export const metadata: Metadata = { title: "Events" };

export default function EventsPage() {
  return (
    <div>
      <Link href="/worlds" className="text-sm text-muted-foreground hover:text-foreground">
        ← Worlds
      </Link>
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Upcoming events</h1>
      <p className="mt-2 text-muted-foreground">Real plans from VYBE communities. Join a community to RSVP.</p>
      <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-3xl bg-white/5" aria-label="Loading" />}>
        <Events />
      </Suspense>
    </div>
  );
}

async function Events() {
  const profile = await requireOnboardedProfile();
  const [events, communities] = await Promise.all([getEvents(), listCommunities(profile.id)]);
  const joined = new Set(communities.filter((c) => c.joined).map((c) => c.slug));

  if (events.length === 0) {
    return (
      <p className="mt-8 rounded-3xl border border-dashed border-white/15 p-8 text-center text-muted-foreground">
        No upcoming events yet. Members can plan one from any community&apos;s Events tab.
      </p>
    );
  }
  return (
    <ul className="mt-8 space-y-3">
      {events.map((e) => (
        <li key={e.id}>
          <EventCard event={e} canRsvp={joined.has(e.communitySlug)} showCommunity />
        </li>
      ))}
    </ul>
  );
}
