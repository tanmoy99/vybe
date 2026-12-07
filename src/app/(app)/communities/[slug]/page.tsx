import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { getEvents, getFeed, listCommunities } from "@/lib/communities";
import { createClient } from "@/lib/supabase/server";
import { CommunityView } from "./community-view";

export const metadata: Metadata = { title: "Community" };

export default function CommunityPage({ params }: PageProps<"/communities/[slug]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/5" aria-label="Loading" />}>
      <Community params={params} />
    </Suspense>
  );
}

async function Community({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await requireOnboardedProfile();
  const community = (await listCommunities(profile.id)).find((c) => c.slug === slug);
  if (!community) notFound();

  const supabase = await createClient();
  const [posts, events, { data: canModerate }] = await Promise.all([
    getFeed(community.id),
    getEvents({ communityId: community.id }),
    supabase.rpc("can_moderate", { p_community: community.id }),
  ]);

  return (
    <div>
      <Link href="/worlds" className="text-sm text-muted-foreground hover:text-foreground">
        ← Worlds
      </Link>
      <CommunityView community={community} initialPosts={posts} events={events} canModerate={Boolean(canModerate)} />
    </div>
  );
}
