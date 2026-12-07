import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { emailSchema } from "@/lib/validation/auth";

/**
 * Every auth email carries a 6-digit code (and a button as a shortcut). Which email is
 * waiting for a code lives in a short-lived httpOnly cookie, so the address never
 * appears in a URL, browser history or server logs.
 */
const PENDING_COOKIE = "vybe-pending-code";

const pendingSchema = z.object({
  email: emailSchema,
  purpose: z.enum(["signup", "login", "reset"]),
  next: z.string().optional(),
});
export type PendingCode = z.infer<typeof pendingSchema>;

/** Remember who is waiting for a code, then show the code screen. */
export async function startCodeStep(pending: PendingCode): Promise<never> {
  (await cookies()).set(PENDING_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60, // the codes expire after an hour too
  });
  redirect("/verify");
}

export async function readPendingCode(): Promise<PendingCode | null> {
  const raw = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = pendingSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearPendingCode() {
  (await cookies()).delete(PENDING_COOKIE);
}

/** "t•••@gmail.com": enough to recognise your own address on screen. */
export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  return `${user.slice(0, 1)}${"•".repeat(Math.min(3, Math.max(1, user.length - 1)))}@${domain}`;
}
