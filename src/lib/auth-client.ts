import { createAuthClient } from "better-auth/react";

function toAuthBaseURL(value: string): string {
  const trimmed = value.replace(/\/$/, "");
  return trimmed.endsWith("/api/auth") ? trimmed : `${trimmed}/api/auth`;
}

// BetterAuth requires an ABSOLUTE baseURL during SSR/prerender. Prefer an
// explicit public URL, then the browser origin, then the server-side env.
// If none is available, fall back to BetterAuth's own default resolution.
const serverOrigin =
  process.env.BETTER_AUTH_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

const origin =
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
  (typeof window === "undefined" ? serverOrigin : window.location.origin) ||
  "";

export const authClient = createAuthClient(
  origin ? { baseURL: toAuthBaseURL(origin) } : {}
);
