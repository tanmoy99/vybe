/** A chat message as the chat screen uses it. */
export type ChatMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  kind: string;
  attachment: unknown;
  /** Signed link for photo messages (private storage), when available. */
  imageUrl?: string | null;
};

export function imagePath(attachment: unknown): string | null {
  if (!attachment || typeof attachment !== "object") return null;
  const p = (attachment as { path?: unknown }).path;
  return typeof p === "string" ? p : null;
}

export function imageSize(attachment: unknown): { width: number; height: number } | null {
  if (!attachment || typeof attachment !== "object") return null;
  const { width, height } = attachment as { width?: unknown; height?: unknown };
  return typeof width === "number" && typeof height === "number" ? { width, height } : null;
}
