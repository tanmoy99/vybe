"use client";

import { useState, useTransition } from "react";
import { EyeOff, MessageCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ReportDialog } from "@/components/vybe/report-dialog";
import type { FeedPost } from "@/lib/communities";
import { cn } from "@/lib/utils";
import { addCommentAction, deleteMineAction, loadCommentsAction, moderateAction, toggleReactionAction, votePollAction } from "../actions";

const EMOJI: Record<string, string> = { heart: "❤️", fire: "🔥", laugh: "😂", hug: "🫂", wow: "😮" };
const EMOJI_LABEL: Record<string, string> = { heart: "love", fire: "fire", laugh: "funny", hug: "hug", wow: "wow" };

type Comment = Awaited<ReturnType<typeof loadCommentsAction>>[number];

function when(iso: string) {
  return new Date(iso).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function PostCard({ post, joined, canModerate, onRemoved }: { post: FeedPost; joined: boolean; canModerate: boolean; onRemoved: () => void }) {
  const [reactions, setReactions] = useState(post.reactions);
  const [mine, setMine] = useState(new Set(post.myReactions));
  const [poll, setPoll] = useState(post.poll);
  const [vote, setVote] = useState(post.myVote);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [hidden, setHidden] = useState(post.hidden);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const totalVotes = poll?.reduce((n, o) => n + o.votes, 0) ?? 0;

  function react(emoji: string) {
    const had = mine.has(emoji);
    setMine((s) => {
      const n = new Set(s);
      if (had) n.delete(emoji);
      else n.add(emoji);
      return n;
    });
    setReactions((r) => ({ ...r, [emoji]: Math.max(0, (r[emoji] ?? 0) + (had ? -1 : 1)) }));
    start(async () => {
      const res = await toggleReactionAction(post.id, emoji);
      if (!res.ok) setError(res.message);
    });
  }

  return (
    <article className={cn("rounded-3xl border border-white/8 bg-white/[0.02] p-5", hidden && "opacity-60")}>
      <header className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium">
          {post.authorLabel}
          {post.isMine && <span className="ml-1 text-muted-foreground">(you{post.isAnonymous ? ", hidden from others" : ""})</span>}
        </span>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          {post.kind === "story" && <span className="rounded-full bg-blush/15 px-2 py-0.5 text-blush">Story</span>}
          <time dateTime={post.createdAt}>{when(post.createdAt)}</time>
        </span>
      </header>
      {hidden && <p className="mt-2 text-xs text-indigo">Hidden by moderators</p>}
      <p className="mt-3 break-words whitespace-pre-wrap">{post.body}</p>

      {poll && (
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">Poll options</legend>
          {poll.map((o) => {
            const pct = totalVotes ? Math.round((o.votes / totalVotes) * 100) : 0;
            return (
              <button
                key={o.id}
                type="button"
                disabled={!joined || pending}
                aria-pressed={vote === o.id}
                onClick={() =>
                  start(async () => {
                    const res = await votePollAction(post.id, o.id);
                    if (!res.ok) return setError(res.message);
                    setPoll((p) =>
                      p!.map((x) => ({ ...x, votes: x.votes + (x.id === o.id ? 1 : 0) - (x.id === vote ? 1 : 0) })),
                    );
                    setVote(o.id);
                  })
                }
                className={cn(
                  "relative flex h-11 w-full items-center justify-between overflow-hidden rounded-xl border border-white/10 px-4 text-left text-sm",
                  vote === o.id && "border-violet",
                )}
              >
                <span className="absolute inset-y-0 left-0 bg-violet/15" style={{ width: vote ? `${pct}%` : 0 }} aria-hidden="true" />
                <span className="relative">{o.label}</span>
                {vote && <span className="relative text-muted-foreground">{pct}%</span>}
              </button>
            );
          })}
          <p className="text-xs text-muted-foreground">
            {totalVotes} vote{totalVotes === 1 ? "" : "s"}
            {!vote && " · vote to see results"}
          </p>
        </fieldset>
      )}

      <footer className="mt-4 flex flex-wrap items-center gap-1">
        {Object.keys(EMOJI).map((e) => (
          <button
            key={e}
            type="button"
            disabled={!joined}
            onClick={() => react(e)}
            aria-pressed={mine.has(e)}
            aria-label={`React ${EMOJI_LABEL[e]}, ${reactions[e] ?? 0}`}
            className={cn(
              "flex h-9 items-center gap-1 rounded-full border border-transparent px-2.5 text-sm disabled:opacity-50",
              mine.has(e) ? "border-violet/50 bg-violet/15" : "hover:bg-white/5",
            )}
          >
            <span aria-hidden="true">{EMOJI[e]}</span>
            {(reactions[e] ?? 0) > 0 && <span className="text-xs">{reactions[e]}</span>}
          </button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => start(async () => setComments(comments ? null : await loadCommentsAction(post.id)))}
          aria-expanded={comments !== null}
        >
          <MessageCircle aria-hidden="true" /> {post.commentCount > 0 ? post.commentCount : ""} Comment{post.commentCount === 1 ? "" : "s"}
        </Button>
        <span className="ml-auto flex items-center">
          {post.isMine ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                start(async () => {
                  if ((await deleteMineAction("post", post.id)).ok) onRemoved();
                })
              }
            >
              <Trash2 aria-hidden="true" /> Delete
            </Button>
          ) : (
            <ReportDialog targetType="post" targetId={post.id} />
          )}
          {canModerate && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                start(async () => {
                  if ((await moderateAction("post", post.id, !hidden)).ok) setHidden(!hidden);
                })
              }
            >
              <EyeOff aria-hidden="true" /> {hidden ? "Unhide" : "Hide"}
            </Button>
          )}
        </span>
      </footer>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {comments && (
        <section aria-label="Comments" className="mt-4 space-y-3 border-t border-white/5 pt-4">
          {comments.map((c) => (
            <div key={c.id} className={cn("rounded-2xl bg-white/[0.03] px-4 py-2", c.hidden && "opacity-60")}>
              <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{c.authorLabel}</span>
                <span className="flex items-center gap-1">
                  {when(c.createdAt)}
                  {c.isMine ? (
                    <button
                      type="button"
                      className="rounded p-1 hover:text-foreground"
                      aria-label="Delete comment"
                      onClick={() =>
                        start(async () => {
                          if ((await deleteMineAction("comment", c.id)).ok) setComments((cs) => cs!.filter((x) => x.id !== c.id));
                        })
                      }
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <ReportDialog
                      targetType="comment"
                      targetId={c.id}
                      trigger={
                        <button type="button" className="rounded p-1 hover:text-foreground" aria-label="Report comment">
                          ⚑
                        </button>
                      }
                    />
                  )}
                  {canModerate && (
                    <button
                      type="button"
                      className="rounded p-1 hover:text-foreground"
                      aria-label={c.hidden ? "Unhide comment" : "Hide comment"}
                      onClick={() =>
                        start(async () => {
                          if ((await moderateAction("comment", c.id, !c.hidden)).ok)
                            setComments((cs) => cs!.map((x) => (x.id === c.id ? { ...x, hidden: !x.hidden } : x)));
                        })
                      }
                    >
                      <EyeOff className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </span>
              </p>
              <p className="mt-1 text-sm break-words whitespace-pre-wrap">{c.body}</p>
            </div>
          ))}
          {joined && (
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  const r = await addCommentAction(post.id, draft);
                  if (!r.ok) return setError(r.message);
                  setDraft("");
                  setComments(await loadCommentsAction(post.id));
                });
              }}
            >
              <label htmlFor={`c-${post.id}`} className="sr-only">
                Add a comment
              </label>
              <Textarea
                id={`c-${post.id}`}
                value={draft}
                onChange={(e) => setDraft(e.currentTarget.value)}
                maxLength={1000}
                rows={1}
                placeholder="Add a comment"
                className="min-h-10 flex-1 rounded-xl text-base"
              />
              <Button type="submit" size="sm" disabled={pending || !draft.trim()}>
                Reply
              </Button>
            </form>
          )}
        </section>
      )}
    </article>
  );
}
