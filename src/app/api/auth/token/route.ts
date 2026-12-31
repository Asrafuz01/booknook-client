import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { auth } from "@/lib/auth";

/**
 * JWT bridge: BetterAuth session -> short-lived HS256 JWT
 * consumed by booknook-server (middleware/verifyJwt.js).
 */
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "JWT_SECRET is not configured" }, { status: 500 });
    }

    const token = await new SignJWT({
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      image: session.user.image ?? null,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("15m")
      .sign(new TextEncoder().encode(secret));

    return NextResponse.json({ token });
  } catch (err) {
    console.error("[auth/token] Failed to create access token:", err);
    return NextResponse.json(
      { error: "Could not create an access token." },
      { status: 500 }
    );
  }
}
