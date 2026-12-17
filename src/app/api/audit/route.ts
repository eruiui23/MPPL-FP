import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  const logs = db
    .prepare(
      `SELECT al.*, u.name as actor_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_user_id
       ORDER BY al.id DESC LIMIT 80`
    )
    .all();

  const institutions = db
    .prepare("SELECT * FROM institutions ORDER BY is_verified ASC, type ASC, id ASC")
    .all();

  return NextResponse.json({
    logs,
    institutions,
    canVerifyInstitutions: user.role === "ADMIN",
  });
}

export async function PATCH(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();

  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Hanya Admin Konsorsium yang berhak memverifikasi NIB/NPSN mitra." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const instId = Number(body.institution_id);
  const isVerified = body.is_verified ? 1 : 0;

  db.prepare("UPDATE institutions SET is_verified = ? WHERE id = ?").run(isVerified, instId);
  logAudit(db, user.id, user.role, "ADMIN_VERIFY_INSTITUTION_NIB", "institutions", instId, {
    is_verified: Boolean(isVerified),
  });

  return NextResponse.json({ ok: true });
}
