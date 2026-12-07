import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { maskEmail, readPendingCode } from "@/lib/auth/pending-code";
import { CodeForm } from "./code-form";

export const metadata: Metadata = { title: "Enter your code" };

const COPY = {
  signup: {
    title: "Check your email",
    body: "We sent a 6-digit code to confirm it's you. If you already have a VYBE account with this email, log in instead.",
    back: { href: "/signup", label: "Use a different email" },
  },
  login: {
    title: "Check your email",
    body: "If this email has a VYBE account, we sent it a 6-digit code to log in.",
    back: { href: "/login", label: "Use a different email" },
  },
  reset: {
    title: "Check your email",
    body: "If this email has a VYBE account, we sent it a 6-digit code. Enter it to choose a new password.",
    back: { href: "/forgot-password", label: "Use a different email" },
  },
} as const;

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="h-80" aria-hidden="true" />}>
      <Verify />
    </Suspense>
  );
}

async function Verify() {
  const pending = await readPendingCode();
  if (!pending) redirect("/login");
  const copy = COPY[pending.purpose];
  return (
    <>
      <p className="text-4xl" aria-hidden="true">
        📬
      </p>
      <h1 className="mt-3 text-2xl font-semibold">{copy.title}</h1>
      <p className="mt-2 text-muted-foreground">
        Sent to <span className="font-medium text-foreground">{maskEmail(pending.email)}</span>. {copy.body}
      </p>
      <CodeForm back={copy.back} />
    </>
  );
}
