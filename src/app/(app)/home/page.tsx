import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { connection } from "next/server";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { getFeed, listCommunities, type FeedPost } from "@/lib/communities";
import { discover, getReadiness, type Candidate } from "@/lib/discovery";
import { getFaces } from "@/lib/faces";
import type { Hue } from "@/lib/hue";
import { getPlans, type PlanItem } from "@/lib/plans";
import { MIN_INTERESTS_FOR_DISCOVERY } from "@/lib/validation/interests";
import { CommunityPost } from "./community-post";
import { Nudge, PeopleRow, PlanPost, StoriesRail } from "./feed-parts";

export const metadata: Metadata = { title: "Home" };

export default function HomePage({ searchParams }: PageProps<"/home">) {
  return (
    <div className="mx-auto max-w-xl">
      <Suspense fallback={<HomeSkeleton />}>
        <Home searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div aria-label="Loading your feed" aria-busy="true">
      <div className="flex gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="size-[68px] shrink-0 animate-pulse rounded-full bg-ink/5" />
        ))}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="mt-6 h-72 animate-pulse rounded-3xl bg-ink/5" />
      ))}
    </div>
  );
}

type Item =
  | { type: "plan"; plan: PlanItem }
  | { type: "post"; post: FeedPost; community: { slug: string; name: string; hue: Hue } };

async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection(); // the feed shows "Tonight", "in 3 days" etc., so it is always rendered per request
  const profile = await requireOnboardedProfile();
  const [{ welcome }, plans, communities, readiness] = await Promise.all([
    searchParams,
    getPlans(),
    listCommunities(profile.id),
    getReadiness(),
  ]);

  const joined = communities.filter((c) => c.joined);
  const canDiscover =
    readiness.hasLocation && readiness.interestCount >= MIN_INTERESTS_FOR_DISCOVERY && readiness.intent !== "communities" && readiness.discoverable && !readiness.paused;

  const [postLists, people, hostFaces] = await Promise.all([
    Promise.all(joined.map(async (c) => (await getFeed(c.id).catch(() => [])).map((post) => ({ post, c })))),
    canDiscover ? discover(profile.id, { limit: 12 }).catch((): Candidate[] => []) : Promise.resolve([] as Candidate[]),
    getFaces([...new Set(plans.map((p) => p.hostId))]).catch(() => ({}) as Awaited<ReturnType<typeof getFaces>>),
  ]);
  const posts = postLists
    .flat()
    .filter(({ post }) => !post.hidden)
    .sort((a, b) => b.post.createdAt.localeCompare(a.post.createdAt))
    .slice(0, 20);

  // Plans soonest first, posts newest first, woven together so the feed always feels varied.
  const items: Item[] = [];
  const max = Math.max(plans.length, posts.length);
  for (let i = 0; i < max; i++) {
    if (plans[i]) items.push({ type: "plan", plan: plans[i] });
    if (posts[i]) items.push({ type: "post", post: posts[i].post, community: { slug: posts[i].c.slug, name: posts[i].c.name, hue: posts[i].c.hue } });
  }
  const peopleAfter = Math.min(2, items.length);

  return (
    <div className="space-y-6">
      {welcome === "1" && (
        <section className="rounded-3xl border border-violet/40 bg-gradient-to-br from-violet/25 to-blush/15 p-5" aria-labelledby="welcome-h">
          <h1 id="welcome-h" className="font-heading text-2xl font-semibold">
            You&apos;re in, {profile.nickname}! 🎉
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            This is your feed: plans to join, posts from your communities and people on your wavelength. Tap ＋ any time to start
            something.
          </p>
        </section>
      )}
      {welcome !== "1" && <h1 className="sr-only">Home</h1>}

      <StoriesRail plans={plans.slice(0, 15)} />

      {!readiness.hasLocation && readiness.intent !== "communities" && (
        <Nudge emoji="📍" title="See who's nearby" body="Add your suburb or postcode to unlock People." href="/radar" cta="Set area" />
      )}
      {joined.length === 0 && (
        <Nudge emoji="🏘️" title="Join a community" body="Their posts and polls will show up right here." href="/worlds#communities" cta="Browse" />
      )}

      {items.length === 0 && people.length === 0 ? (
        <EmptyFeed />
      ) : (
        <ol className="space-y-6" aria-label="Your feed">
          {items.map((item, i) => (
            <Fragment key={item.type === "plan" ? `p-${item.plan.id}` : `c-${item.post.id}`}>
              <li>{item.type === "plan" ? <PlanPost plan={item.plan} hostFace={hostFaces[item.plan.hostId] ?? null} /> : <CommunityPost post={item.post} community={item.community} />}</li>
              {i === peopleAfter - 1 && people.length > 0 && (
                <li>
                  <PeopleRow people={people} />
                </li>
              )}
            </Fragment>
          ))}
          {items.length === 0 && people.length > 0 && (
            <li>
              <PeopleRow people={people} />
            </li>
          )}
        </ol>
      )}

      {(items.length > 0 || people.length > 0) && (
        <div className="py-8 text-center">
          <p className="text-3xl" aria-hidden="true">
            ✨
          </p>
          <p className="mt-2 font-heading text-lg font-semibold">You&apos;re all caught up</p>
          <p className="mt-1 text-sm text-muted-foreground">Nothing else for now. Why not get something going?</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/plans/new" className="rounded-full bg-gradient-to-r from-violet to-blush px-5 py-2.5 text-sm font-semibold text-background">
              Start a plan
            </Link>
            <Link href="/worlds#communities" className="rounded-full border border-ink/15 px-5 py-2.5 text-sm font-medium">
              Find communities
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyFeed() {
  return (
    <div className="rounded-3xl border border-dashed border-ink/15 p-10 text-center">
      <p className="text-4xl" aria-hidden="true">
        🌱
      </p>
      <p className="mt-3 font-heading text-lg font-semibold">Your feed is just getting started</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Start the first plan or join a community, and this space fills up fast.</p>
      <Link href="/plans/new" className="mt-5 inline-block rounded-full bg-gradient-to-r from-violet to-blush px-5 py-2.5 text-sm font-semibold text-background">
        Start a plan
      </Link>
    </div>
  );
}
