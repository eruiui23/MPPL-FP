import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { evaluateMatch } from "@/lib/domain";
import { logAudit } from "@/lib/db";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  let sql = `
    SELECT a.*, v.title as vacancy_title, v.type as vacancy_type, v.city as vacancy_city,
           v.institution_id as company_id, ic.name as company_name,
           u.name as graduate_name, gp.nim_nisn, gp.major, gp.institution_id as school_id,
           iscl.name as school_name
    FROM applications a
    JOIN vacancies v ON v.id = a.vacancy_id
    JOIN institutions ic ON ic.id = v.institution_id
    JOIN graduate_profiles gp ON gp.id = a.graduate_id
    JOIN users u ON u.id = gp.user_id
    JOIN institutions iscl ON iscl.id = gp.institution_id
  `;
  const params: number[] = [];

  if (user.role === "LULUSAN" && user.graduate_id) {
    sql += " WHERE a.graduate_id = ?";
    params.push(user.graduate_id);
  } else if (user.role === "GALANGAN" || user.role === "PELABUHAN") {
    sql += " WHERE v.institution_id = ?";
    params.push(user.institution_id);
  } else if (user.role === "SEKOLAH") {
    sql += " WHERE gp.institution_id = ?";
    params.push(user.institution_id);
  }

  sql += " ORDER BY a.match_score DESC, a.updated_at DESC";
  const rows = db.prepare(sql).all(...params);
  return NextResponse.json({ applications: rows });
}

export async function POST(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();

  if (user.role !== "LULUSAN" || !user.graduate_id) {
    return NextResponse.json(
      { error: "Silakan beralih ke peran LULUSAN untuk melamar lowongan/magang." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const vacancyId = Number(body.vacancy_id);
  if (!vacancyId) {
    return NextResponse.json({ error: "vacancy_id wajib diisi." }, { status: 400 });
  }

  const match = evaluateMatch(db, user.graduate_id, vacancyId);

  // US-05 HARD SAFETY GATE K3/BKI!
  if (!match.k3GatePassed) {
    logAudit(db, user.id, user.role, "SAFETY_GATE_K3_BLOCKED", "vacancies", vacancyId, {
      graduate_id: user.graduate_id,
      reason: "Sertifikat K3/BKI belum TERVERIFIKASI atau sudah EXPIRED",
    });
    return NextResponse.json(
      {
        error:
          "DIBLOKIR SAFETY GATE K3/BKI: Lowongan ini mewajibkan sertifikat keselamatan K3/BKI berstatus VERIFIED & masih berlaku. Silakan ajukan/tunggu verifikasi resmi dari LSP/BKI di menu Sertifikasi.",
        safetyGateBlocked: true,
        match,
      },
      { status: 422 }
    );
  }

  const existing = db
    .prepare("SELECT id FROM applications WHERE vacancy_id = ? AND graduate_id = ?")
    .get(vacancyId, user.graduate_id) as { id: number } | undefined;
  if (existing) {
    return NextResponse.json({ error: "Anda sudah melamar lowongan ini sebelumnya." }, { status: 409 });
  }

  const res = db
    .prepare(
      `INSERT INTO applications (vacancy_id, graduate_id, match_score, match_breakdown, k3_gate_passed, status)
       VALUES (?, ?, ?, ?, 1, 'APPLIED')`
    )
    .run(vacancyId, user.graduate_id, match.score, JSON.stringify(match.breakdown));

  logAudit(db, user.id, user.role, "SUBMIT_APPLICATION_PASSED_K3", "applications", Number(res.lastInsertRowid), {
    vacancy_id: vacancyId,
    match_score: match.score,
  });

  return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid), match });
}

export async function PATCH(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();
  const body = await req.json();
  const appId = Number(body.id);

  if (!appId) {
    return NextResponse.json({ error: "id lamaran wajib diisi." }, { status: 400 });
  }

  if (["GALANGAN", "PELABUHAN", "ADMIN"].includes(user.role)) {
    const status = body.status;
    const hours = body.internship_hours !== undefined ? Number(body.internship_hours) : undefined;
    if (status) {
      db.prepare("UPDATE applications SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
        status,
        appId
      );
    }
    if (hours !== undefined && !Number.isNaN(hours)) {
      db.prepare("UPDATE applications SET internship_hours = ?, updated_at = datetime('now') WHERE id = ?").run(
        hours,
        appId
      );
    }
    logAudit(db, user.id, user.role, "UPDATE_APPLICATION_STATUS", "applications", appId, {
      status,
      internship_hours: hours,
    });
    return NextResponse.json({ ok: true });
  }

  if (user.role === "SEKOLAH") {
    db.prepare("UPDATE applications SET school_validated = 1, updated_at = datetime('now') WHERE id = ?").run(
      appId
    );
    logAudit(db, user.id, user.role, "VALIDATE_INTERNSHIP_HOURS", "applications", appId, {
      school_validated: true,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Anda tidak memiliki izin mengubah status lamaran." }, { status: 403 });
}
