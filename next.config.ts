import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

function supabaseOrigins() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return "";
  const { protocol, host } = new URL(url);
  const ws = protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${host} ${ws}//${host}`;
}

/** Photos are served from Supabase Storage via short-lived signed links. */
function supabaseHttpOrigin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return url ? new URL(url).origin : "";
}

// Inline scripts are needed without nonces; move to nonce-based CSP via proxy
// once third-party scripts are settled.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseHttpOrigin()}`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseOrigins()}`,
  // Map previews for places shared in chat (keyless Google Maps embed).
  "frame-src https://www.google.com https://maps.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Old onboarding steps (merged into the 3-step flow) resume wherever the member left off.
  async redirects() {
    return [
      { source: "/onboarding/languages", destination: "/onboarding", permanent: false },
      { source: "/onboarding/energy", destination: "/onboarding", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Geolocation stays available to our own origin for the optional "suggest my suburb" helper.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
