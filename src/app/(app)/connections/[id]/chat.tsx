"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, Flag, LoaderCircle, MoreVertical, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { PersonAvatar, type Face } from "@/components/vybe/person-avatar";
import { ReportDialog } from "@/components/vybe/report-dialog";
import { imagePath, type ChatMessage } from "@/lib/chat-attachments";
import { ImagePrepError, prepareImage } from "@/lib/image-prep";
import { toPlace, type SharedPlace } from "@/lib/places";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { blockAction, markReadAction, sendAttachmentAction, sendMessageAction, unmatchAction } from "../actions";
import { AttachMenu, PhotoBubble, PlaceCard } from "./attachments";

type Message = ChatMessage & { sending?: boolean };

export function Chat({
  conversationId,
  me,
  peer,
  initialMessages,
}: {
  conversationId: string;
  me: string;
  peer: { id: string; nickname: string; kind: string; canMessage: boolean; face: Face | null };
  initialMessages: Message[];
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState(!peer.canMessage);
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  // Realtime: RLS ensures only conversation members receive these rows.
  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    (async () => {
      // Authenticate the socket first; otherwise it subscribes as anon and RLS refuses it.
      const { data } = await supabase.auth.getSession();
      if (cancelled || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      channel = supabase
        .channel(`conversation:${conversationId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
          async (payload) => {
            const m = payload.new as Message;
            if (m.kind === "image") {
              // Sign the photo for this viewer; Storage RLS checks they're in the conversation.
              const path = imagePath(m.attachment);
              if (path) m.imageUrl = (await supabase.storage.from("chat-media").createSignedUrl(path, 3600)).data?.signedUrl ?? null;
            }
            setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
            if (m.sender_id !== me) void markReadAction(conversationId);
          },
        )
        .subscribe();
    })();

    void markReadAction(conversationId);
    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [conversationId, me]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function send() {
    const body = draft.trim();
    if (!body) return;
    start(async () => {
      const res = await sendMessageAction(conversationId, body);
      if (!res.ok) {
        setError(res.message);
        if (/closed/.test(res.message)) setClosed(true);
        return;
      }
      setError(null);
      setDraft("");
      if (res.id) {
        setMessages((prev) =>
          prev.some((x) => x.id === res.id)
            ? prev
            : [...prev, { id: res.id!, sender_id: me, body, created_at: new Date().toISOString(), kind: "text", attachment: null }],
        );
      }
    });
  }

  function failed(message: string) {
    setError(message);
    if (/closed/.test(message)) setClosed(true);
  }

  async function sendPhoto(file: File) {
    const tempId = `temp-${crypto.randomUUID()}`;
    let localUrl: string | null = null;
    try {
      const { blob, width, height } = await prepareImage(file);
      localUrl = URL.createObjectURL(blob);
      const attachment = { path: `${conversationId}/${crypto.randomUUID()}.jpg`, width, height };
      // Show it straight away while it uploads.
      setMessages((prev) => [
        ...prev,
        { id: tempId, sender_id: me, body: "📷 Photo", created_at: new Date().toISOString(), kind: "image", attachment, imageUrl: localUrl, sending: true },
      ]);
      const supabase = createClient();
      const up = await supabase.storage.from("chat-media").upload(attachment.path, blob, { contentType: "image/jpeg", upsert: false });
      if (up.error) throw new ImagePrepError("The photo didn't upload. Check your connection and try again.");
      const res = await sendAttachmentAction(conversationId, "image", attachment);
      if (!res.ok || !res.id) throw new ImagePrepError(res.message);
      setError(null);
      setMessages((prev) => {
        const withoutTemp = prev.filter((x) => x.id !== tempId);
        if (withoutTemp.some((x) => x.id === res.id)) return withoutTemp; // realtime got there first
        return [...withoutTemp, { id: res.id!, sender_id: me, body: "📷 Photo", created_at: new Date().toISOString(), kind: "image", attachment, imageUrl: localUrl }];
      });
    } catch (e) {
      setMessages((prev) => prev.filter((x) => x.id !== tempId));
      failed(e instanceof ImagePrepError ? e.message : "That photo couldn't be sent.");
    }
  }

  function sendPlace(place: SharedPlace) {
    start(async () => {
      const res = await sendAttachmentAction(conversationId, "location", place);
      if (!res.ok) return failed(res.message);
      setError(null);
      if (res.id) {
        setMessages((prev) =>
          prev.some((x) => x.id === res.id)
            ? prev
            : [...prev, { id: res.id!, sender_id: me, body: `📍 ${place.name}`, created_at: new Date().toISOString(), kind: "location", attachment: place }],
        );
      }
    });
  }

  return (
    <div className="-mt-4 flex h-[calc(100dvh-11rem)] flex-col md:h-[calc(100dvh-9rem)]">
      <header className="flex items-center gap-3 border-b border-ink/5 pb-3">
        <Button asChild variant="ghost" size="icon" aria-label="Back to connections">
          <Link href="/connections">
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
        <PersonAvatar id={peer.id} face={peer.face} className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-lg font-semibold">{peer.nickname}</h1>
          <p className="text-xs text-muted-foreground">{peer.kind === "dating" ? "Dating match" : "Friendship match"}</p>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Conversation options">
              <MoreVertical aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="glass mx-auto max-w-md rounded-t-3xl border-ink/10 pb-8">
            <SheetHeader>
              <SheetTitle>{peer.nickname}</SheetTitle>
              <SheetDescription>Safety options. They won&apos;t be notified.</SheetDescription>
            </SheetHeader>
            <div className="grid gap-2 px-4">
              <ReportDialog
                targetType="user"
                targetId={peer.id}
                trigger={
                  <Button variant="outline">
                    <Flag aria-hidden="true" /> Report {peer.nickname}
                  </Button>
                }
              />
              <form action={unmatchAction.bind(null, conversationId)}>
                <Button type="submit" variant="outline" className="w-full">
                  Unmatch
                </Button>
              </form>
              <Button
                variant="destructive"
                onClick={() =>
                  start(async () => {
                    const r = await blockAction(peer.id);
                    if (r.ok) router.push("/connections");
                  })
                }
              >
                Block
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto py-4" role="log" aria-live="polite" aria-label={`Messages with ${peer.nickname}`}>
        {messages.length === 0 && (
          <p className="mx-auto max-w-sm py-10 text-center text-sm text-muted-foreground">
            You matched! Start with something you both love. Keep personal details like your address private until you
            trust someone.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={cn("group flex items-end gap-1", mine ? "justify-end" : "justify-start")}>
              {!mine && (
                <ReportDialog
                  targetType="message"
                  targetId={m.id}
                  trigger={
                    <button
                      type="button"
                      className="order-last rounded-full p-1 text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      aria-label="Report this message"
                    >
                      <Flag className="size-3.5" aria-hidden="true" />
                    </button>
                  }
                />
              )}
              {m.kind === "image" ? (
                <PhotoBubble url={m.imageUrl ?? null} attachment={m.attachment} caption={m.body} mine={mine} sending={m.sending} />
              ) : m.kind === "location" && toPlace(m.attachment) ? (
                <PlaceCard place={toPlace(m.attachment)!} mine={mine} />
              ) : (
                <p
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-2 break-words whitespace-pre-wrap",
                    mine ? "rounded-br-md bg-violet text-primary-foreground" : "rounded-bl-md bg-surface-2",
                  )}
                >
                  {m.body}
                  <span className="sr-only">
                    {mine ? " (you)" : ` (${peer.nickname})`}, {new Date(m.created_at).toLocaleTimeString()}
                  </span>
                </p>
              )}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {closed ? (
        <p className="rounded-2xl border border-ink/10 p-4 text-center text-sm text-muted-foreground">This conversation has ended.</p>
      ) : (
        <form
          className="flex items-end gap-2 border-t border-ink/5 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <AttachMenu disabled={pending} onPhoto={(f) => void sendPhoto(f)} onPlace={sendPlace} />
          <label htmlFor="message" className="sr-only">
            Message
          </label>
          <Textarea
            id="message"
            value={draft}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            maxLength={2000}
            rows={1}
            placeholder="Write a message"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl text-base"
          />
          <Button type="submit" size="icon" disabled={pending || !draft.trim()} aria-label="Send">
            {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <SendHorizontal aria-hidden="true" />}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="pt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
