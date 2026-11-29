import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://booknookdb:booknook12345@ac-4k3atat-shard-00-00.rvqbejn.mongodb.net:27017,ac-4k3atat-shard-00-01.rvqbejn.mongodb.net:27017,ac-4k3atat-shard-00-02.rvqbejn.mongodb.net:27017/booknookdb?ssl=true&replicaSet=atlas-ufmj9q-shard-0&authSource=admin";
if (!process.env.MONGODB_URI) {
  console.warn("[auth] MONGODB_URI is not set; falling back to local MongoDB.");
}
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME ?? "booknookdb";

const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET;
if (!BETTER_AUTH_SECRET) {
  console.warn("[auth] BETTER_AUTH_SECRET is not set; auth requests will fail until configured.");
}

// Production must resolve to an absolute public URL, even if Vercel env is missing.
const PRODUCTION_URL = "https://booknook-client-roan-nine.vercel.app";
const VERCEL_URL = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const BETTER_AUTH_URL =
  process.env.BETTER_AUTH_URL ??
  VERCEL_URL ??
  (process.env.NODE_ENV === "production" ? PRODUCTION_URL : "http://localhost:3000");

// Only register Google when both credentials exist; an empty OAuth config caused
// POST /api/auth/sign-in/social to throw a 500 on Vercel.
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const googleConfig =
  GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
    ? { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } }
    : {};
if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  console.warn("[auth] Google OAuth credentials are missing; social sign-in is disabled.");
}

// Reuse one MongoClient per serverless instance instead of creating a new one
// on every cold start/module evaluation.
const globalForMongo = globalThis as typeof globalThis & {
  booknookMongoClient?: MongoClient;
};
const client = globalForMongo.booknookMongoClient ?? new MongoClient(MONGODB_URI);
globalForMongo.booknookMongoClient = client;
const db = client.db(MONGODB_DB_NAME);

/**
 * BetterAuth server config.
 * - MongoDB adapter stores users/sessions/accounts.
 * - Email+password enabled, autoSignIn disabled so registration lands on /login.
 * - No email verification / forgot-password email sending (demo scope).
 */
export const auth = betterAuth({
  appName: "BookNook",
  secret: BETTER_AUTH_SECRET,
  baseURL: BETTER_AUTH_URL,
  trustedOrigins: [
    BETTER_AUTH_URL,
    VERCEL_URL,
    "https://booknook-client-roan-nine.vercel.app",
    "http://localhost:3000",
  ].filter((origin): origin is string => Boolean(origin)),
  database: mongodbAdapter(db, { transaction: false }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    // matches the client-side register rule (min 6 chars)
    minPasswordLength: 6,
  },
  socialProviders: googleConfig,
});
