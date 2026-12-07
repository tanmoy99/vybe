"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { FieldError, FormAlert, SubmitButton, type FormState } from "@/components/vybe/form";
import { cn } from "@/lib/utils";
import { resendCodeAction, verifyCodeAction } from "../actions";

const RESEND_WAIT = 60; // Supabase allows one email a minute per address

export function CodeForm({ back }: { back: { href: string; label: string } }) {
  const [state, verify, verifying] = useActionState<FormState, FormData>(verifyCodeAction, {});
  const [resendState, resend, resending] = useActionState<FormState, FormData>(resendCodeAction, {});
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(RESEND_WAIT);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.fieldErrors?.code;

  // Count down to the next allowed resend; restart after each resend.
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  function onCode(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    // Six digits typed or pasted: submit straight away, like the iPhone's autofill expects.
    if (digits.length === 6 && !verifying) requestAnimationFrame(() => formRef.current?.requestSubmit());
  }

  return (
    <div className="mt-6 space-y-5">
      <FormAlert state={state.fieldErrors ? {} : state} />
      <form ref={formRef} action={verify} className="space-y-5" noValidate>
        <div className="space-y-2">
          <label htmlFor="code" className="text-sm font-medium">
            6-digit code
          </label>
          <input
            id="code"
            name="code"
            value={code}
            onChange={(e) => onCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={7}
            autoFocus
            placeholder="••••••"
            aria-invalid={errors?.length ? true : undefined}
            aria-describedby={errors?.length ? "code-error" : undefined}
            className={cn(
              "h-16 w-full rounded-2xl border border-ink/15 bg-background pl-[0.5em] text-center font-mono text-3xl tracking-[0.5em] outline-none transition-colors placeholder:text-ink/20 focus:border-violet focus:ring-4 focus:ring-violet/20",
              errors?.length && "border-destructive",
            )}
          />
          <FieldError id="code-error" errors={errors} />
        </div>
        <SubmitButton size="lg" disabled={code.length !== 6 || verifying}>
          Continue
        </SubmitButton>
      </form>

      <div className="space-y-3 border-t border-ink/8 pt-5 text-center text-sm">
        <FormAlert state={resendState} />
        <p className="text-muted-foreground">Nothing yet? It can take a minute. Check your spam folder too.</p>
        <form action={(fd) => { setWait(RESEND_WAIT); return resend(fd); }}>
          <button
            type="submit"
            disabled={wait > 0 || resending}
            className="text-violet underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline"
          >
            {resending ? "Sending…" : wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
          </button>
        </form>
        <Link href={back.href} className="block text-muted-foreground hover:text-foreground">
          {back.label}
        </Link>
      </div>
    </div>
  );
}
