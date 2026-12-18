import { NextResponse } from "next/server";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { logAudit } from "@/lib/db";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    const db = ensureSeeded();
    logAudit(db, user.id, user.role, "USER_LOGOUT", "users", user.id, {
      email: user.email,
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
  });
  return res;
}
