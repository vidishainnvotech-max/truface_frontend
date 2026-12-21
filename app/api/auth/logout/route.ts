import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/api/server";

export async function POST() {
  const res = NextResponse.json({ success: true, message: "Signed out." });
  clearSessionCookie(res);
  return res;
}
