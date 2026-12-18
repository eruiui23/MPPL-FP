import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  // Strict RBAC: ONLY DISNAKER and ADMIN can view governance audit trail & partner registry
  if (!["DISNAKER", "ADMIN"].includes(user.role)) {
    return NextResponse.json(
      { error: "Halaman audit & daftar legalitas mitra hanya dapat diakses oleh Disnaker dan Sekretariat Konsorsium." },
      { status: 403 }
    );
  }

  const rawLogs = db
    .prepare(
      `SELECT al.*, u.name as actor_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_user_id
       ORDER BY al.id DESC LIMIT 80`
    )
    .all() as Array<Record<string, unknown>>;

  // Privacy Guard: Anonymize company actor identity on INPUT_PRIVATE_DEMAND so k-anonymity can NEVER leak via audit log!
  const logs = rawLogs.map((l) => {
    if (l.action === "INPUT_PRIVATE_DEMAND") {
      return {
        ...l,
        actor_name: "Mitra Industri (Teranonimisasi)",
        target_id: "PRIVAT",
      };
    }
    return l;
  });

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
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Hanya Sekretariat Konsorsium (ADMIN) yang berhak memverifikasi NIB/NPSN mitra." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const instId = Number(body.institution_id);
  const isVerified = body.is_verified ? 1 : 0;

  if (!instId) {
    return NextResponse.json({ error: "institution_id wajib diisi." }, { status: 400 });
  }

  const upd = db.prepare("UPDATE institutions SET is_verified = ? WHERE id = ?").run(isVerified, instId);
  if (upd.changes === 0) {
    return NextResponse.json({ error: "Institusi tidak ditemukan." }, { status: 404 });
  }

  logAudit(db, user.id, user.role, "ADMIN_VERIFY_INSTITUTION_NIB", "institutions", instId, {
    is_verified: Boolean(isVerified),
  });

  return NextResponse.json({ ok: true });
}
