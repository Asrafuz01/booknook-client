import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

// BetterAuth + the MongoDB adapter require the Node.js runtime on Vercel.
export const runtime = "nodejs";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;
export const POST = handler.POST;
