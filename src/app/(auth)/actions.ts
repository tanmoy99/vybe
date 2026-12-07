"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/vybe/form";
import { siteUrl } from "@/lib/env";
import { clearPendingCode, readPendingCode, startCodeStep } from "@/lib/auth/pending-code";
import { createClient } from "@/lib/supabase/server";
import {
  magicLinkSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
  emailSchema,
} from "@/lib/validation/auth";

function fieldErrors(error: z.ZodError): FormState {
  return { fieldErrors: z.flattenError(error).fieldErrors as FormState["fieldErrors"] };
}

const PURPOSE_TYPE = { signup: "signup", login: "email", reset: "recovery" } as const;

export async function verifyCodeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const pending = await readPendingCode();
  if (!pending) return { message: "This page has expired. Please start again." };
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6) return { fieldErrors: { code: ["Enter the 6-digit code from the email."] } };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: pending.email, token: code, type: PURPOSE_TYPE[pending.purpose] });
  if (error) {
    if (error.status === 429) return { message: "Too many tries. Please wait a few minutes, then try again." };
    if (error.code === "otp_expired") return { fieldErrors: { code: ["That code is wrong or has expired. Check the newest email, or send a new code."] } };
    return { fieldErrors: { code: ["That code didn't work. Check the newest email, or send a new code."] } };
  }

  await clearPendingCode();
  if (pending.purpose === "signup") redirect("/onboarding");
  if (pending.purpose === "reset") redirect("/update-password");
  redirect(safeNextPath(pending.next));
}

export async function resendCodeAction(_prev: FormState, _formData: FormData): Promise<FormState> {
  void _formData;
  const pending = await readPendingCode();
  if (!pending) return { message: "This page has expired. Please start again." };
  const supabase = await createClient();
  const { email } = pending;
  const { error } =
    pending.purpose === "signup"
      ? await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${siteUrl()}/auth/confirm?next=/onboarding` } })
      : pending.purpose === "reset"
        ? await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/confirm?next=/update-password` })
        : await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${siteUrl()}/auth/confirm?next=/home` } });
  if (error?.status === 429) return { message: "Please wait a minute before asking for another code." };
  return { ok: true, message: "We've sent a new code. It can take a minute to arrive, and check your spam folder too." };
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  // Echoed back on failure so the form keeps what was typed. The password is never echoed.
  const values = {
    email: String(formData.get("email") ?? ""),
    dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
    adultAttested: formData.get("adultAttested") ? "on" : "",
    termsAccepted: formData.get("termsAccepted") ? "on" : "",
  };
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    dateOfBirth: formData.get("dateOfBirth"),
    adultAttested: formData.get("adultAttested") ?? undefined,
    termsAccepted: formData.get("termsAccepted") ?? undefined,
  });
  if (!parsed.success) return { ...fieldErrors(parsed.error), values };

  const { email, password, dateOfBirth } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=/onboarding`,
      // Validated again (and then stripped) by the handle_new_user trigger.
      data: { date_of_birth: dateOfBirth, adult_attested: true, terms_accepted: true },
    },
  });

  if (error) {
    // Code and status only: enough to diagnose from Vercel logs without logging personal data.
    console.error("signUp failed", { code: error.code, status: error.status });
    if (error.code === "weak_password") {
      return { fieldErrors: { password: [error.message] }, values };
    }
    if (error.code === "over_email_send_rate_limit") {
      return { message: "We're getting a lot of sign-ups right now and couldn't send your confirmation email. Please try again in an hour.", values };
    }
    if (error.status === 429) {
      return { message: "Too many attempts. Please wait a minute and try again.", values };
    }
    if (error.code === "email_address_not_authorized" || error.code === "email_address_invalid" || /sending/i.test(error.message)) {
      return { message: "We couldn't send a confirmation email to that address just now. Please try again later.", values };
    }
    // Database trigger rejections surface as a generic auth error; don't leak internals.
    return { message: "We couldn't create your account. Check your details and try again.", values };
  }

  // With email confirmation off, Supabase signs the new member in straight away.
  if (data.session) redirect("/onboarding");

  // The code step looks the same whether or not the email already exists (prevents account enumeration).
  return startCodeStep({ email, purpose: "signup" });
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return fieldErrors(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      // Right password, email never confirmed: send a fresh code and ask for it.
      await supabase.auth.resend({ type: "signup", email: parsed.data.email });
      return startCodeStep({ email: parsed.data.email, purpose: "signup" });
    }
    if (error.status === 429) return { message: "Too many attempts. Please wait a minute and try again." };
    return { message: "That email and password don't match an account." };
  }
  redirect(safeNextPath(formData.get("next")));
}

export async function magicLinkAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = magicLinkSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return fieldErrors(parsed.error);

  const supabase = await createClient();
  // shouldCreateUser: false. New accounts must go through sign-up and its age gate.
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: `${siteUrl()}/auth/confirm?next=/home` },
  });
  if (error?.status === 429) return { message: "Too many attempts. Please wait a minute and try again." };
  // Same next step whether or not the account exists (prevents account enumeration).
  return startCodeStep({ email: parsed.data.email, purpose: "login", next: safeNextPath(formData.get("next")) });
}

export async function requestPasswordResetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.object({ email: emailSchema }).safeParse({ email: formData.get("email") });
  if (!parsed.success) return fieldErrors(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/update-password`,
  });
  if (error?.status === 429) return { message: "Too many attempts. Please wait a minute and try again." };
  return startCodeStep({ email: parsed.data.email, purpose: "reset" });
}

export async function updatePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { message: "Your reset code has expired. Please request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { fieldErrors: { password: ["Choose a password you haven't used before."] } };
    if (error.code === "weak_password") return { fieldErrors: { password: [error.message] } };
    return { message: "We couldn't update your password. Please request a new reset code." };
  }
  redirect("/home");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
