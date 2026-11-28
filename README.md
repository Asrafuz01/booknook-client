# BookNook

A small online library — **add a book, borrow a book, return a book**.

- **Repos:** `booknook-client` (this repo, Next.js UI + auth) and sibling `../booknook-server` (Express + MongoDB API)
- **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui + Swiper + framer-motion + next-themes + BetterAuth + MongoDB + jose + sonner

## Live site

- **Client (Vercel):** `https://booknook-client.vercel.app` — replace with your real Vercel domain after deployment.
- **API (Render):** `https://booknook-server.onrender.com` — set `NEXT_PUBLIC_API_URL` to this URL in Vercel.
- **Local development:** client `http://localhost:3000`, API `http://localhost:5000`.

## Features

- Email/password and Google sign-in via BetterAuth, with a 15-minute JWT bridge to the Express API.
- Add books with an ImgBB-hosted cover, category, description, and copy count.
- Browse every book publicly in a responsive card grid with availability badges and details pages.
- Borrow in one click with a chosen return date; duplicate borrows and zero-copy cases are rejected.
- Manage your own books with pre-filled edit dialogs and a custom (non-`window.confirm`) delete confirmation.
- Track active borrows in a table and return books with per-row loading feedback.
- Swiper home banner, dynamic six-book New Arrivals shelf, and reader-focused landing sections.
- Dark / light / system theme toggle in the navbar via `next-themes`, with hydration-safe mounting.
- Subtle fade-up reveals on the home sections and New Arrivals cards via `framer-motion`, respecting Next.js 16 prerender boundaries.

## Audit findings & fixes (polish pass)

- **Auth/JWT:** BetterAuth session → `/api/auth/token` → 15-minute HS256 JWT remains intact; `JWT_SECRET` on the server is now read per request, so tests/scripts that load env after import still work.
- **CORS:** the API now accepts a comma-separated `CLIENT_URL` plus `localhost`/`127.0.0.1`, so a deployed Vercel origin works alongside local dev.
- **Private reloads:** `ProtectedRoute` still never redirects while `isPending`; no session leaks to `/login` on refresh.
- **Toasts/content:** no native browser dialogs and no filler placeholder copy anywhere in `src/`; mutations use sonner success/error toasts.
- **Production build safety:** footer year is now client-only state; URL-hooking components (navbar, protected pages, register) and Swiper are wrapped in `<Suspense>` for Next.js 16 prerendering. `npm.cmd run build` passes all 13 routes.
- **Visual polish:** book covers now use a uniform portrait `aspect-[3/4]` with `object-cover` on Home, `/books`, and `/my-books`; cards remain equal-height with bottom-aligned actions. Navbar shows the active route, the header/footer spacing and type hierarchy are tightened, and `/books/[id]` sets the browser tab title to the loaded book.
- **Discovery:** `/books` now has client-side search (title/author/category) and a category filter while keeping the 3-column desktop grid.
- **Real data:** `booknook-server/seed.js` loads 10 diverse, real books with Open Library covers so New Arrivals and `/books` are populated immediately.
- **Reload/return safety:** `ProtectedRoute` preserves the current query string in `callbackUrl`, the login guard rejects `/\\`, `//`, whitespace, and backslashes (open-redirect hardening), and the Borrow dialog re-checks the session before posting.
- **Titles/404:** `/books/[id]` sets the tab title to the loaded book and the custom 404 sets `BookNook | Page Not Found`; both restore sensible titles on unmount.
- **Concurrency:** the API enforces one active borrow per book/user with a unique index and rolls back the copy decrement if a duplicate insert wins the race — the client surfaces that as a sonner error toast.
- **Toasts:** Home now reports an unreachable API via toast while still showing its safe inline fallback.

### Seed the library

```bash
cd ../booknook-server
copy .env.example .env        # fill MONGODB_URI and JWT_SECRET
npm.cmd install
node seed.js                  # idempotent: safe to run again
```

Seeded books are owned by `team@booknook.com`, so editing/deleting them is intentionally restricted — add your own book from `/add-book` to test owner-only PATCH/DELETE.

## Current progress

### Milestone 1 — client setup ✅

- Next.js 16.4.6 App Router (`src/app/`), TypeScript, Tailwind CSS v4 (`src/app/globals.css`), shadcn/ui (13 components in `src/components/ui/`, `cn` in `src/lib/utils.ts`).
- Dependencies installed: `better-auth`, `mongodb`, `jose`, `lucide-react`, `swiper`, `sonner`.
- Config: `next.config.ts`, `eslint.config.mjs`, `components.json`.

### Milestone 2 — auth ✅ (verified: `npx.cmd tsc --noEmit` → 0 errors)

Files created/changed (verified to exist):

| File | Purpose |
|---|---|
| `src/lib/auth.ts` | `betterAuth` + `mongodbAdapter` (`better-auth/adapters/mongodb`) on `MONGODB_URI`/`MONGODB_DB_NAME` (default `booknook`); `emailAndPassword: { enabled: true, autoSignIn: false, minPasswordLength: 6 }`; `socialProviders.google` via `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`; **no** email verification / forgot-password sending. Default user schema stores `name`, `email`, `image` (Photo-URL). |
| `src/app/api/auth/[...all]/route.ts` | `GET` + `POST` via `toNextJsHandler(auth)` — all BetterAuth endpoints. |
| `src/app/api/auth/token/route.ts` | JWT bridge: `auth.api.getSession({ headers: await headers() })` → 401 if unauthenticated, otherwise 15-minute HS256 JWT `{ id, email, name, image }` signed with `jose` + `JWT_SECRET` → `{ token }`. Payload matches `booknook-server` `middleware/verifyJwt.js` (`sub \|\| id`, `email`, `name`). |
| `src/lib/auth-client.ts` | `createAuthClient` from `better-auth/react` → `authClient` (`signIn`, `signUp`, `signOut`, `useSession`). |
| `src/lib/api.ts` | `fetchWithAuth(path, init)` — fetches `/api/auth/token`, attaches `Authorization: Bearer <token>`, calls `NEXT_PUBLIC_API_URL`. Throws if unauthenticated. |
| `src/components/protected-route.tsx` | Client guard: centered spinner while `useSession().isPending` (**never redirects while loading** — reloading a private route keeps logged-in users); once resolved with no session → `/login?callbackUrl=<currentPath>`. |
| `src/app/login/page.tsx` | Title **Login**, Email, Password, "Forget Password" (info toast: reset disabled for demo), Login button, `/register` link, "Continue with Google" (Google only). Errors inline + sonner toast. Success → `callbackUrl` (open-redirect guarded: same-origin paths only) or `/`. `useSearchParams` wrapped in `<Suspense>` (required for prod build). |
| `src/app/register/page.tsx` | Title **Register**, Name, Email, Photo-URL, Password, Register button, `/login` link, "Continue with Google". Password validated client-side (≥1 uppercase, ≥1 lowercase, ≥6 chars) with inline error + blocked submit. Success → toast + redirect `/login` (no auto-login: `autoSignIn: false`). |
| `src/app/layout.tsx` | Added `<Toaster richColors position="top-right" />` from `sonner`. |
| `.env.example` | `MONGODB_URI`, `MONGODB_DB_NAME=booknook`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=http://localhost:3000`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, `NEXT_PUBLIC_API_URL=http://localhost:5000`, `NEXT_PUBLIC_IMGBB_API_KEY`. |

**State at end of Milestone 2 (superseded by 3A below):** no BookNook feature UI, `ProtectedRoute` not yet used, no sign-out button, no calls to `booknook-server` yet, no runtime testing of auth flows.

### Milestone 3A — shared shell ✅ (verified: `npx.cmd tsc --noEmit` → 0 errors)

All files below were verified to exist; this milestone only completed the remaining `layout.tsx` wiring.

| File | Purpose |
|---|---|
| `src/components/navbar.tsx` | Client navbar: BookNook logo + name, public links Home (`/`) / All Books (`/books`), auth-only Add Book (`/add-book`) / My Books (`/my-books`) / My Borrows (`/my-borrows`), Login + Register when logged out, avatar dropdown (name, email, My Profile, Logout) when logged in, loading skeleton while session resolves, responsive hamburger menu. Logout calls `authClient.signOut()`, toasts success/error, then `router.push("/")` + `router.refresh()`. |
| `src/components/footer.tsx` | BookNook logo + name, authentic description of the add/borrow/return library, Quick Links, contact info (email / phone / address), social links with the **new X logo SVG** (not the Twitter bird) plus GitHub / Facebook / LinkedIn, and a dynamic copyright line. |
| `src/app/profile/page.tsx` | `<ProtectedRoute>`-wrapped profile: avatar (photo URL with initials fallback), name, email, and account info card. |
| `src/app/not-found.tsx` | Custom 404 with "Back to Home" link (`/`). |
| `src/app/layout.tsx` | `<Navbar />`, `<main className="min-h-screen">{children}</main>`, `<Footer />`, `<Toaster richColors position="top-right" />`; metadata `title: { default: "BookNook | Home", template: "BookNook | %s" }` and a real description. |
| `src/app/login/layout.tsx`, `src/app/register/layout.tsx`, `src/app/profile/layout.tsx` | Per-route metadata titles **Login**, **Register**, **My Profile** (separate layouts because the pages are client components). |

**State at end of Milestone 3A** (superseded by 3B-Client below): feature pages did not exist yet.

### Milestone 3B-Client — library UI ✅ (verified: `npx.cmd tsc --noEmit` → 0 errors)

| File | Purpose |
|---|---|
| `src/types/book.ts` | Shared `Book` interface (`_id`, `title`, `author`, `category`, `image`, `description`, `totalCopies`, `availableCopies`, `addedByName`, `addedByEmail`, `createdAt`) plus `BOOK_CATEGORIES` (`Fiction`, `Science`, `History`, `Kids`, `Others`). |
| `src/lib/api.ts` | Exports `API_URL` and `uploadToImgbb(file)`: posts `FormData` to `https://api.imgbb.com/1/upload?key=...`, returns `data.data.url`, throws clear errors for a missing key / failed upload. `fetchWithAuth` unchanged. |
| `src/app/add-book/page.tsx` | `<ProtectedRoute>` form: title, author, category select, total copies (≥ 1), ImgBB file upload (spinner + preview + error toast), description, read-only session name/email; POSTs `/books` then redirects to `/my-books`. |
| `src/app/books/page.tsx` | Public `GET ${API_URL}/books`, loading spinner, error toast, responsive 1/2/3-column grid of equal-height cards with uniform image aspect, category + availability badges, and "View Details" links. |
| `src/app/books/[id]/page.tsx` | `<ProtectedRoute>` details view via `fetchWithAuth("GET /books/:id")` with loading and 404 handling; full metadata, "Borrow This Book" (disabled + "Not Available" at 0 copies), and a borrow dialog with read-only user name/email, return date defaulting to +7 days, POST `/borrows`, and local `availableCopies` decrement on success. |
| `src/app/my-books/page.tsx` | `<ProtectedRoute>` list from `GET /books?email=<user.email>`, loading spinner; per-book Edit dialog pre-filled with all editable fields (PATCH `/books/:id`) and a **custom** delete confirmation dialog (never `window.confirm`) calling DELETE `/books/:id`; state updates + sonner toasts. |
| `src/app/add-book/layout.tsx`, `src/app/books/layout.tsx`, `src/app/books/[id]/layout.tsx`, `src/app/my-books/layout.tsx` | Metadata titles **Add Book**, **All Books**, **Book Details**, **My Books** (pages are client components, so titles live in layouts). |

**State at end of Milestone 3B-Client** (superseded by Milestone 4 below): `/my-borrows` was linked but had no page.

### Milestone 4 — My Borrows ✅ (verified: `npx.cmd tsc --noEmit` → 0 errors)

| File | Purpose |
|---|---|
| `src/app/my-borrows/page.tsx` | `<ProtectedRoute>` page fetching `GET /borrows` via `fetchWithAuth` (loading spinner, error toast). Responsive shadcn `Table` with **Image / Title / Borrow Date / Return Date / Action** columns, dates formatted with `toLocaleDateString`, and a per-row `Return Book` button that disables itself while calling `DELETE /borrows/:id`, removes the row on success, and shows sonner success/error toasts. Clean empty state links to `/books`. |
| `src/app/my-borrows/layout.tsx` | Metadata `title: "My Borrows"` → renders **BookNook | My Borrows** via the root template. |

**State at end of Milestone 4** (superseded by Milestone 5 below): the home page was still the create-next-app starter.

### Milestone 5 — Home page & README polish ✅ (verified: `npx.cmd tsc --noEmit` → 0 errors)

| File | Purpose |
|---|---|
| `src/components/home-slider.tsx` | Swiper slider using `swiper/react` + `swiper/modules` (`Navigation`, `Pagination`, `Autoplay`) and Swiper CSS; three slides with original copy ("Your next great read is here", "Add a book, grow the library", "Borrow, read, return") and a "Browse Books" link on each. |
| `src/app/page.tsx` | BookNook home: Swiper banner, **New Arrivals** fetched from `GET ${NEXT_PUBLIC_API_URL}/books?limit=6` (spinner, safe inline fallback when the API is unreachable, max 6 uniform cards with Image/Title/Author/Category and View Details), "See All Books" link, plus **How Borrowing Works** (3 steps) and **Why Readers Love BookNook** (4 highlights). |
| `src/app/layout.tsx` | Root metadata unchanged: `BookNook | Home` default and `BookNook | %s` template. |

**Quality checks:** no filler placeholder copy and no native browser dialogs across `src/`. Runtime flows are still untested (needs `.env.local`, MongoDB, server, and a real ImgBB key).

## Auth architecture

```
Browser ── authClient (better-auth/react) ──▶ /api/auth/[...all] (BetterAuth)
   │                                              │
   │                                          mongodbAdapter ──▶ MongoDB (users/sessions/accounts)
   │
   ├──▶ /api/auth/token ── getSession ──▶ jose SignJWT (HS256, 15m, JWT_SECRET) ──▶ { token }
   │
   └──▶ fetchWithAuth(...) ── attaches Bearer <token> ──▶ NEXT_PUBLIC_API_URL (booknook-server)
                                                            └─ verified by middleware/verifyJwt.js
```

- **Two secrets:** `BETTER_AUTH_SECRET` (BetterAuth cookies/encryption) and `JWT_SECRET` (must equal the server's `JWT_SECRET` for the bridge to verify).
- **Password rules are aligned:** client rejects <6 chars / missing case before submit; server `minPasswordLength: 6` accepts the same range.
- **Google OAuth** requires real `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` (redirect URI: `BETTER_AUTH_URL/api/auth/callback/google`); email/password works without them.
- `mongodb` is in Next.js's default `serverExternalPackages` list — no `next.config.ts` change needed.

## Next step — post-Milestone 5

1. Runtime-test the full flow with `.env.local` (client + server), MongoDB, and a real `NEXT_PUBLIC_IMGBB_API_KEY`.
2. Consider an overdue indicator on `/my-borrows` (compare `returnDate` with today).
3. Add basic search/filtering to `/books` and automated API tests on the server.

## Handoff notes (for any future session / AI)

- **Read first:** this README, `package.json`, `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/api.ts`, `src/types/book.ts`, `src/components/protected-route.tsx`, `src/app/layout.tsx`, then `../booknook-server/README.md`.
- **Verified state:** full task-by-task audit complete; `npx.cmd tsc --noEmit` and `npm.cmd run build` pass, all route/metadata files exist, and the server's JS files pass `node --check`. Live integration suite: **35/35** API checks passed against MongoDB + Express (CRUD, ownership, JWT, atomic copies, duplicate/out-of-stock borrows, returns, unique index). Unique borrow index + rollback close the concurrent double-borrow race; `seed.js` is idempotent by title+author. Browser-only flows (Google OAuth, ImgBB upload, Vercel/Render hosting) still need a real account and browser.
- **Conventions:** App Router under `src/app/`; shadcn components in `src/components/ui/`; Tailwind v4 theme in `globals.css` (no `tailwind.config`); `cn` from `src/lib/utils.ts`; use `npx.cmd` / `npm.cmd` (PowerShell blocks `npm.ps1`).
- **Gotchas:**
  - `useSearchParams` must stay inside `<Suspense>` or the production build fails.
  - `ProtectedRoute` must never redirect while `isPending` — that would kick logged-in users to `/login` on reload.
  - No `.env*` file is committed; copy `.env.example` → `.env.local`. Never commit secrets.
  - `autoSignIn: false` is intentional — registration must land on `/login`, not auto-login.
  - Password reset / email verification are intentionally disabled (demo, no email provider) — "Forget Password" only shows an info toast.
   - Route titles live in small `layout.tsx` files (`login`, `register`, `profile`, `add-book`, `books`, `books/[id]`, `my-books`, `my-borrows`) because those pages are client components and cannot export `metadata`; the root layout supplies only the default/template.
   - Borrow records use `borrowDate` (ISO string) and `returnDate` (date string or null); `My Borrows` formats both with `toLocaleDateString` and removes a row only after DELETE `/borrows/:id` succeeds.
   - Book ownership on the API is by `addedByEmail`, never user id; `My Books` filters with `?email=<session.user.email>` and edit/delete are 403 for other users.
   - Book images are hosted on ImgBB (`NEXT_PUBLIC_IMGBB_API_KEY`); the edit dialog accepts an image **URL** and does not re-upload a file.
   - Duplicate borrow / out-of-stock errors come from the server (`400` with a `message`); the details dialog shows them via `toast.error` and only decrements local `availableCopies` on success.
   - `/books` and the home New Arrivals shelf are public: they use plain `fetch(API_URL + "/books...")`, not `fetchWithAuth`; the home page silently falls back if the API is unreachable.
   - `/books` search/filter is client-side over the already-fetched list; the API endpoint count stays at exactly 8.
   - Seed data belongs to `team@booknook.com`; logged-in users see it but can only PATCH/DELETE books they added themselves.
  - This Next.js version differs from training data — check `node_modules/next/dist/docs/` per `AGENTS.md` before writing Next.js code.
- **If limits are hit mid-task:** update this README's progress section with exactly what was completed vs. remaining, keep changes scoped, and run `npx.cmd tsc --noEmit` (or `npm.cmd run build`) to confirm the tree is green.

## GitHub & deployment notes

- **Commit history:** `booknook-client` has 23 logical local commits on `main` (setup, auth, shell, each feature page, audit fixes, README); `booknook-server` has 8 (setup, DB/JWT, books, borrows, index/audit, seed, docs). Seed verification: `node seed.js` run twice reported 10 documents / 10 unique title+author keys both times.
- Push the two repos to GitHub separately; `booknook-client` is the Next.js UI and `booknook-server` is the Express API.
- **Vercel (client):** import the client repo and set `NEXT_PUBLIC_API_URL` to the Render API URL, plus `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (the Vercel origin), `JWT_SECRET`, Google credentials, and `NEXT_PUBLIC_IMGBB_API_KEY`.
- **Render (server):** deploy the server repo as a Web Service with `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET` (identical to Vercel's), and `CLIENT_URL` (the Vercel origin).
- **Reload / session notes:** BetterAuth cookies are scoped to the current origin, so `localhost` and the deployed site do **not** share sessions. `JWT_SECRET` must match on both services or the `/api/auth/token` bridge fails. After rotating secrets or changing `BETTER_AUTH_URL`, sign out and back in (clear cookies if needed). `ProtectedRoute` never redirects while `isPending`, so reloading a private route keeps a valid session.
- **Cold starts:** a sleeping free Render instance makes the first request slow; the New Arrivals spinner/fallback and page loading states handle this gracefully.

## Getting started

```bash
npm install
copy .env.example .env.local   # fill MONGODB_URI, BETTER_AUTH_SECRET, JWT_SECRET (+ Google creds)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — `/login` and `/register` are live. Other scripts: `npm run build`, `npm start`, `npm run lint`.
