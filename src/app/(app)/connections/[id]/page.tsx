import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOnboardedProfile } from "@/lib/auth/dal";
import { imagePath } from "@/lib/chat-attachments";
import { getFace } from "@/lib/faces";
import { createClient } from "@/lib/supabase/server";
import { Chat } from "./chat";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage({ params }: PageProps<"/connections/[id]">) {
  return (
    <Suspense fallback={<div className="h-[70dvh] animate-pulse rounded-3xl bg-ink/5" aria-label="Loading chat" />}>
      <ChatLoader params={params} />
    </Suspense>
  );
}

async function ChatLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const profile = await requireOnboardedProfile();
  const supabase = await createClient();

  const { data: peers } = await supabase.rpc("conversation_peer", { p_conversation: id });
  const peer = peers?.[0];
  if (!peer) notFound();

  const [{ data: messages }, face] = await Promise.all([
    supabase
      .from("messages")
      .select("id, sender_id, body, created_at, kind, attachment")
      .eq("conversation_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    getFace(peer.person_id),
  ]);
  const rows = (messages ?? []).reverse();

  // Photos live in private storage: sign them for this viewer (RLS checks membership).
  const paths = rows.flatMap((m) => (m.kind === "image" ? [imagePath(m.attachment)] : [])).filter((p): p is string => Boolean(p));
  const { data: signed } = paths.length ? await supabase.storage.from("chat-media").createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return (
    <Chat
      conversationId={id}
      me={profile.id}
      peer={{ id: peer.person_id, nickname: peer.nickname, kind: peer.match_kind, canMessage: peer.can_message, face }}
      initialMessages={rows.map((m) => ({ ...m, imageUrl: m.kind === "image" ? (urls.get(imagePath(m.attachment) ?? "") ?? null) : null }))}
    />
  );
}
