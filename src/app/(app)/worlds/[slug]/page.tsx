import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { DiscoveryExplorer } from "@/components/vybe/discovery-explorer";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { listCommunities } from "@/lib/communities";
import { discover, getReadiness, RateLimitedError } from "@/lib/discovery";
import { getCategories } from "@/lib/interests";
import { MIN_INTERESTS_FOR_DISCOVERY } from "@/lib/validation/interests";

export const metadata: Metadata = { title: "World" };

export default function WorldPage({ params }: PageProps<"/worlds/[slug]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/5" aria-label="Loading" />}>
      <World params={params} />
    </Suspense>
  );
}

async function World({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await requireOnboardedProfile();
  const category = (await getCategories()).find((c) => c.slug === slug);
  if (!category) notFound();

  const [readiness, communities] = await Promise.all([getReadiness(), listCommunities(profile.id)]);
  const related = communities.filter((c) => c.interestCategoryId === category.id);
  const ready =
    readiness.hasLocation && readiness.interestCount >= MIN_INTERESTS_FOR_DISCOVERY && readiness.discoverable && !readiness.paused && readiness.intent !== "communities";

  let people: Awaited<ReturnType<typeof discover>> = [];
  let error: string | null = null;
  if (ready) {
    try {
      people = await discover(profile.id, { mode: "all", category: slug });
    } catch (e) {
      error = e instanceof RateLimitedError ? e.message : "Couldn't load people right now.";
    }
  }

  return (
    <div>
      <Link href="/worlds" className="text-sm text-muted-foreground hover:text-foreground">
        ← Taste Galaxy
      </Link>
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{category.world_name}</h1>
      <p className="mt-2 text-muted-foreground">{category.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`/me/interests/${slug}`}>Edit my {category.name.toLowerCase()} picks</Link>
        </Button>
        {related.map((c) => (
          <Button key={c.id} asChild variant="outline" size="sm">
            <Link href={`/communities/${c.slug}`}>{c.name} community</Link>
          </Button>
        ))}
      </div>

      <section aria-labelledby="people-h" className="mt-10">
        <h2 id="people-h" className="text-xl font-semibold">
          People who share your {category.name.toLowerCase()} taste
        </h2>
        {!ready ? (
          <p className="mt-3 rounded-2xl border border-dashed border-white/15 p-6 text-muted-foreground">
            Open{" "}
            <Link href="/radar" className="text-violet underline-offset-4 hover:underline">
              Radar
            </Link>{" "}
            first (home area and {MIN_INTERESTS_FOR_DISCOVERY}+ interests) to meet people in this world.
          </p>
        ) : error ? (
          <p role="alert" className="mt-3 text-destructive">
            {error}
          </p>
        ) : (
          <div className="mt-4">
            <DiscoveryExplorer initial={people} category={slug} showModes={false} />
          </div>
        )}
      </section>
    </div>
  );
}
