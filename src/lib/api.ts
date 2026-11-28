// On Vercel, NEXT_PUBLIC_API_URL must point at the deployed API. If it is
// missing, use the live server rather than localhost:5000 in the browser.
const PRODUCTION_API_URL = "https://booknook-server-xi.vercel.app";
const LOCAL_API_URL = "http://localhost:5000";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development" ? LOCAL_API_URL : PRODUCTION_API_URL);

/**
 * Fetch a short-lived JWT from /api/auth/token (BetterAuth session -> jose JWT)
 * and attach it as `Authorization: Bearer <token>` when calling NEXT_PUBLIC_API_URL.
 * Throws if the user is not authenticated (token endpoint returns 401).
 */
export async function fetchWithAuth(path: string, init?: RequestInit): Promise<Response> {
  const tokenRes = await fetch("/api/auth/token");
  if (!tokenRes.ok) {
    throw new Error("You must be signed in to perform this action.");
  }

  const { token } = (await tokenRes.json()) as { token?: string };
  if (!token) {
    throw new Error("Could not obtain an access token.");
  }

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${API_URL}${path}`, { ...init, headers });
}

type ImgbbResponse = {
  data?: { url?: string };
  error?: { message?: string };
};

/** Upload an image file to ImgBB and return the hosted URL. */
export async function uploadToImgbb(file: File): Promise<string> {
  const key = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!key) {
    throw new Error("Image uploads are unavailable: NEXT_PUBLIC_IMGBB_API_KEY is not set.");
  }

  const formData = new FormData();
  formData.append("image", file);

  let response: Response;
  try {
    response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`,
      { method: "POST", body: formData }
    );
  } catch {
    throw new Error("Image upload failed. Check your connection and try again.");
  }

  const payload = (await response.json().catch(() => null)) as ImgbbResponse | null;
  if (!response.ok || !payload?.data?.url) {
    throw new Error(payload?.error?.message || "Image upload failed. Please try again.");
  }
  return payload.data.url;
}
