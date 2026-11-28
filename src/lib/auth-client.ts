import { createAuthClient } from "better-auth/react";

// Prefer an explicitly configured public auth URL; otherwise use the same-origin
// relative API route. Never hardcode localhost in production bundles.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "/api/auth",
});
