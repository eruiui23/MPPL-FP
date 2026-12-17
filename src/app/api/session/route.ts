import { NextResponse } from "next/server";
import { getDemoAccounts, getSessionUser, SESSION_COOKIE } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { logAudit } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  const accounts = getDemoAccounts();
  return NextResponse.json({ user, accounts });
}

export async function POST(req: Request) {
  const body = await req.json();
  if (body.action === "reset") {
    const db = ensureSeeded(true);
    logAudit(db, 7, "ADMIN", "RESET_DEMO_SEED", "system", "all", {
      note: "Database demo direset ke kondisi awal pilot Surabaya-Gresik-Batam",
    });
    const user = await getSessionUser(6);
    const accounts = getDemoAccounts();
    const res = NextResponse.json({ ok: true, user, accounts });
    res.cookies.set(SESSION_COOKIE, String(user.id), { path: "/", maxAge: 60 * 60 * 24 * 7 });
    return res;
  }

  const userId = Number(body.userId);
  if (!userId) {
    return NextResponse.json({ error: "userId wajib diisi" }, { status: 400 });
  }
  const user = await getSessionUser(userId);
  const res = NextResponse.json({ ok: true, user });
  res.cookies.set(SESSION_COOKIE, String(user.id), { path: "/", maxAge: 60 * 60 * 24 * 7 });
  return res;
}
