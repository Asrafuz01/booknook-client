# BookNook

A small online library — **add a book, borrow a book, return a book**. Readers can browse a shared catalog, view book details, add their own titles with cover images, and borrow/return copies with live availability tracking.

## Live Deployment

- **Client (Vercel):** https://booknook-client-roan-nine.vercel.app
- **API (Vercel):** https://booknook-server-xi.vercel.app

## Features

- **Browse books** — public catalog grid with search, category filtering, availability badges, and uniform cover thumbnails.
- **View details** — dedicated book page with full metadata, added-by info, and a borrow action.
- **Add / edit / delete user-owned books** — protected forms with ImgBB image upload, pre-filled edit dialogs, and a custom delete confirmation modal (no browser `confirm`).
- **Borrow & return with `$inc` copy tracking** — borrow dialog with a return date, atomic availability decrement on borrow and increment on return; disabled "Not Available" state at zero copies.
- **Prevent duplicate active borrows** — one active borrow per book per user, enforced on the server with a unique index and surfaced as an error toast.
- **Authentication with BetterAuth + JWT** — email/password and Google sign-in, MongoDB adapter, and a 15-minute HS256 JWT bridge to the Express API; protected routes preserve the intended URL after login.

## Tech Stack

**Client:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, BetterAuth (React client), sonner, Swiper, framer-motion, next-themes, lucide-react

**Server:** Express.js, MongoDB (native driver), jose (JWT), cors, dotenv

**Services:** MongoDB Atlas, ImgBB (cover image hosting), Vercel (client + server)

## Local Setup

### Prerequisites
- Node.js 20+
- A MongoDB connection string (Atlas or local)
- An ImgBB API key (for cover uploads)

### Client
```bash
cd booknook-client
npm install
copy .env.example .env.local   # fill in the values below
npm run dev
```

Required client environment variables (see `.env.example`):
- `MONGODB_URI`, `MONGODB_DB_NAME`
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `JWT_SECRET` (must match the server)
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_IMGBB_API_KEY`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (optional, for Google sign-in)

### Server
```bash
cd booknook-server
npm install
copy .env.example .env   # fill in the values below
npm run dev
```

Required server environment variables (see `.env.example`):
- `MONGODB_URI`, `MONGODB_DB_NAME`
- `JWT_SECRET` (must match the client)
- `CLIENT_URL`

The API listens on `http://localhost:5000` by default.

## Project Structure

```
booknook-client/
├── src/
│   ├── app/            # Next.js App Router pages & route handlers
│   ├── components/     # Navbar, Footer, ProtectedRoute, UI primitives
│   ├── lib/            # auth, auth-client, api helpers, utils
│   └── types/          # Shared TypeScript types
└── ...

booknook-server/
├── api/                # Vercel serverless entrypoint
├── config/             # MongoDB connection helper
├── middleware/         # JWT verification
├── routes/             # books & borrows routers
└── index.js            # Express app
```

## License

This project is for educational/demo purposes.