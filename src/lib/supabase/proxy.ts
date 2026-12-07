import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { ADMIN_INTERNAL_PATH, adminPublicPath } from "@/lib/admin-path";
import { supabasePublicEnv } from "@/lib/env";

const PROTECTED_PREFIXES = [
  "/onboarding", "/home", "/discover", "/universe", "/plans", "/radar", "/worlds", "/communities", "/events",
  "/connections", "/notifications", "/me", "/settings", "/admin",
];
const AUTH_PAGES = ["/login", "/signup"];

/**
 * Refreshes the Supabase session cookie on every matched request and performs
 * optimistic redirects. This is NOT the authorisation boundary: every page and
 * server action re-checks the user through the DAL (src/lib/auth/dal.ts).
 */
export async function updateSession(request: NextRequest) {
  const target = adminRewrite(request);
  const pass = () => (target ? NextResponse.rewrite(target, { request }) : NextResponse.next({ request }));
  let response = pass();
  const { url, key } = supabasePublicEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([header, value]) => response.headers.set(header, value));
      },
    },
  });

  // Do not run code between createServerClient and getClaims(): it validates the
  // JWT and refreshes an expired session.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;

  if (!signedIn && PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = `?next=${encodeURIComponent(pathname)}`;
    return withCookies(NextResponse.redirect(loginUrl), response);
  }

  if (signedIn && AUTH_PAGES.includes(pathname)) {
    const home = request.nextUrl.clone();
    home.pathname = "/home";
    home.search = "";
    return withCookies(NextResponse.redirect(home), response);
  }

  return response;
}

/**
 * The secret admin path shows the internal console; the internal path itself shows "not found",
 * so the console can only be reached through the secret.
 */
function adminRewrite(request: NextRequest): URL | null {
  const { pathname, search } = request.nextUrl;
  const isInternal = pathname === ADMIN_INTERNAL_PATH || pathname.startsWith(`${ADMIN_INTERNAL_PATH}/`);
  if (isInternal) return new URL("/_not-found-admin", request.url);
  const secret = adminPublicPath();
  if (secret && pathname === secret) return new URL(`${ADMIN_INTERNAL_PATH}${search}`, request.url);
  return null;
}

function withCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}
