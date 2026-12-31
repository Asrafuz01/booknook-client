"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

/**
 * Client-side route guard.
 * - While the session is resolving (isPending) it renders a centered spinner
 *   and NEVER redirects, so reloading a private route never kicks a
 *   logged-in user to /login.
 * - Once resolved with no session, it redirects to
 *   /login?callbackUrl=<currentPath>.
 */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { data: session, isPending, error } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const lastErrorRef = useRef<string | null>(null);

  useEffect(() => {
    if (!error) return;
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Could not verify your session. Please try again.";
    if (lastErrorRef.current === message) return;
    lastErrorRef.current = message;
    toast.error(message);
  }, [error]);

  useEffect(() => {
    if (isPending) return; // never redirect while loading
    if (!session) {
      // Preserve query params so login returns the user to their exact intent.
      const search = typeof window === "undefined" ? "" : window.location.search;
      const hash = typeof window === "undefined" ? "" : window.location.hash;
      router.replace(`/login?callbackUrl=${encodeURIComponent(`${pathname}${search}${hash}`)}`);
    }
  }, [isPending, session, router, pathname]);

  if (isPending) {
    return (
      <div className="flex min-h-[60vh] flex-1 items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!session) return null; // redirect in progress

  return <>{children}</>;
}
