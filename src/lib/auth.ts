import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME ?? "booknook";

const client = new MongoClient(MONGODB_URI);
const db = client.db(MONGODB_DB_NAME);

/**
 * BetterAuth server config (Milestone 2).
 * - MongoDB adapter (native driver) stores users/sessions/accounts.
 * - Email+password enabled, autoSignIn disabled so registration
 *   redirects cleanly to /login without creating a session.
 * - No email verification / forgot-password email sending (demo scope).
 */
export const auth = betterAuth({
  appName: "BookNook",
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [
    process.env.BETTER_AUTH_URL,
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
  // Default user schema already stores name, email and image (Photo-URL).
});
