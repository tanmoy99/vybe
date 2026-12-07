"use client";

import { useState, useTransition } from "react";
import { CalendarPlus, LoaderCircle, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Community, EventItem, FeedPost } from "@/lib/communities";
import { HUE_DOT } from "@/lib/hue";
import { cn } from "@/lib/utils";
import { createPostAction, joinCommunityAction, loadMorePostsAction } from "../actions";
import { EventCard, EventComposer } from "./events";
import { PostCard } from "./post-card";

type Kind = "discussion" | "story" | "poll";

const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: "discussion", label: "Discussion", hint: "Posted with your nickname." },
  { value: "story", label: "Anonymous story", hint: "Your nickname is hidden from everyone. Moderators can still act on abuse." },
  { value: "poll", label: "Poll", hint: "Ask a question with 2 to 6 options." },
];

export function CommunityView({
  community,
  initialPosts,
  events,
  canModerate,
}: {
  community: Community;
  initialPosts: FeedPost[];
  events: EventItem[];
  canModerate: boolean;
}) {
  const [joined, setJoined] = useState(community.joined);
  const [posts, setPosts] = useState(initialPosts);
  const [hasMore, setHasMore] = useState(initialPosts.length === 20);
  const [tab, setTab] = useState<"posts" | "events" | "about">("posts");
  const [kind, setKind] = useState<Kind>("discussion");
  const [body, setBody] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [pending, start] = useTransition();

  function toggleJoin() {
    start(async () => {
      const r = await joinCommunityAction(community.id, community.slug, !joined);
      if (r.ok) setJoined(!joined);
      setMessage({ ok: r.ok, text: r.message });
    });
  }

  function submitPost() {
    start(async () => {
      const r = await createPostAction({
        communityId: community.id,
        slug: community.slug,
        kind,
        body,
        anonymous: kind === "story",
        pollOptions: kind === "poll" ? options : [],
      });
      setMessage({ ok: r.ok, text: r.message });
      if (r.ok) {
        setBody("");
        setOptions(["", ""]);
        setPosts(await loadMorePostsAction(community.id, null));
      }
    });
  }

  return (
    <div className="mt-4">
      <header className="glass rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs tracking-wider text-muted-foreground uppercase">
              <span className={cn("size-2 rounded-full", HUE_DOT[community.hue])} aria-hidden="true" />
              {community.kind === "cultural" ? "Cultural circle" : community.kind === "local" ? "Local circle" : "Interest circle"}
            </p>
            <h1 className="mt-2 text-3xl font-semibold">{community.name}</h1>
            <p className="mt-1 text-muted-foreground">{community.tagline}</p>
            <p className="mt-3 inline-flex items-center gap-1 text-sm text-muted-foreground">
              <Users className="size-4" aria-hidden="true" />
              {community.memberCount} member{community.memberCount === 1 ? "" : "s"}
            </p>
          </div>
          <Button onClick={toggleJoin} variant={joined ? "outline" : "default"} disabled={pending}>
            {joined ? "Leave" : "Join community"}
          </Button>
        </div>
        {canModerate && (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo/10 px-3 py-1 text-xs text-indigo">
            <ShieldCheck className="size-3.5" aria-hidden="true" /> You can moderate this community
          </p>
        )}
      </header>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={cn("mt-4 text-sm", message.ok ? "text-violet" : "text-destructive")}>
          {message.text}
        </p>
      )}

      <div role="tablist" aria-label="Community sections" className="mt-6 flex gap-1 border-b border-white/5">
        {(["posts", "events", "about"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "-mb-px h-11 border-b-2 px-4 text-sm capitalize",
              tab === t ? "border-violet text-foreground" : "border-transparent text-muted-foreground",
            )}
          >
            {t === "events" ? `Events (${events.length})` : t}
          </button>
        ))}
      </div>

      {tab === "posts" && (
        <div role="tabpanel" className="mt-6 space-y-4">
          {joined ? (
            <section aria-label="New post" className="rounded-3xl border border-white/8 bg-white/[0.02] p-4">
              <div role="radiogroup" aria-label="Post type" className="flex flex-wrap gap-1.5">
                {KINDS.map((k) => (
                  <button
                    key={k.value}
                    type="button"
                    role="radio"
                    aria-checked={kind === k.value}
                    onClick={() => setKind(k.value)}
                    className={cn(
                      "h-9 rounded-full border border-white/10 px-3 text-sm",
                      kind === k.value ? "border-violet bg-violet/15" : "text-muted-foreground",
                    )}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{KINDS.find((k) => k.value === kind)?.hint}</p>
              <label htmlFor="post-body" className="sr-only">
                {kind === "poll" ? "Poll question" : "Post"}
              </label>
              <Textarea
                id="post-body"
                value={body}
                onChange={(e) => setBody(e.currentTarget.value)}
                maxLength={2000}
                rows={3}
                placeholder={kind === "poll" ? "Ask a question" : kind === "story" ? "Share your story" : "Start a conversation"}
                className="mt-3 rounded-xl text-base"
              />
              {kind === "poll" && (
                <div className="mt-3 space-y-2">
                  {options.map((o, i) => (
                    <input
                      key={i}
                      value={o}
                      maxLength={80}
                      aria-label={`Option ${i + 1}`}
                      placeholder={`Option ${i + 1}`}
                      onChange={(e) => {
                        const v = e.currentTarget.value;
                        setOptions((prev) => prev.map((x, j) => (j === i ? v : x)));
                      }}
                      className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-base"
                    />
                  ))}
                  {options.length < 6 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setOptions((p) => [...p, ""])}>
                      Add option
                    </Button>
                  )}
                </div>
              )}
              <div className="mt-3 flex justify-end">
                <Button onClick={submitPost} disabled={pending || !body.trim()}>
                  {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                  Post
                </Button>
              </div>
            </section>
          ) : (
            <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-muted-foreground">
              Join to post, comment and react. You can read along first.
            </p>
          )}

          {posts.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No posts yet. Start the first conversation.</p>
          ) : (
            <ul className="space-y-4">
              {posts.map((p) => (
                <li key={p.id}>
                  <PostCard post={p} joined={joined} canModerate={canModerate} onRemoved={() => setPosts((prev) => prev.filter((x) => x.id !== p.id))} />
                </li>
              ))}
            </ul>
          )}
          {hasMore && (
            <div className="text-center">
              <Button
                variant="outline"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const more = await loadMorePostsAction(community.id, posts[posts.length - 1].createdAt);
                    setPosts((prev) => [...prev, ...more]);
                    setHasMore(more.length === 20);
                  })
                }
              >
                Load older posts
              </Button>
            </div>
          )}
        </div>
      )}

      {tab === "events" && (
        <div role="tabpanel" className="mt-6 space-y-4">
          {joined && !showEventForm && (
            <Button variant="outline" onClick={() => setShowEventForm(true)}>
              <CalendarPlus aria-hidden="true" /> Plan an event
            </Button>
          )}
          {joined && showEventForm && (
            <EventComposer communityId={community.id} slug={community.slug} onDone={() => setShowEventForm(false)} />
          )}
          {events.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No upcoming events yet.</p>
          ) : (
            <ul className="space-y-3">
              {events.map((e) => (
                <li key={e.id}>
                  <EventCard event={e} canRsvp={joined} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === "about" && (
        <div role="tabpanel" className="mt-6 space-y-6">
          <p>{community.description}</p>
          <section aria-labelledby="rules-h">
            <h2 id="rules-h" className="text-lg font-semibold">
              Community rules
            </h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted-foreground">
              {community.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
              <li>VYBE&apos;s Terms and Safety rules apply everywhere.</li>
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
