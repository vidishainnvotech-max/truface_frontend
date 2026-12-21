import { NextResponse } from "next/server";
import { getSession, unauthorized } from "@/lib/api/server";

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized("Not authenticated.");
  return NextResponse.json({ success: true, user: session.user });
}
