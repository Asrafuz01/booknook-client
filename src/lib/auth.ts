import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
if (!process.env.MONGODB_URI) {
  console.warn("[auth] MONGODB_URI is not set; falling back to local MongoDB.");
}
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME ?? "booknook";

// Vercel always provides VERCEL_URL even when BETTER_AUTH_URL was not configured.
const VERCEL_URL = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const BETTER_AUTH_URL = process.env.BETTER_AUTH_URL ?? VERCEL_URL;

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
  secret: process.env.BETTER_AUTH_SECRET,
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
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },
});
