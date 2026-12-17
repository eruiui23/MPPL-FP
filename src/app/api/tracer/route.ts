import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  if (user.role === "DISNAKER") {
    return NextResponse.json(
      {
        error:
          "Akses Disnaker pada tracer study dibatasi ke data agregat di Analitik & Kesenjangan (UU PDP & Safe Harbor).",
      },
      { status: 403 }
    );
  }

  const employers = db
    .prepare("SELECT id, name, city FROM institutions WHERE type IN ('GALANGAN','PELABUHAN') ORDER BY name ASC")
    .all();

  let sql = `
    SELECT tr.*, u.name as graduate_name, gp.nim_nisn, gp.city, gp.tracer_token,
           iscl.name as school_name, gp.institution_id as school_id,
           iemp.name as employer_institution_name
    FROM tracer_responses tr
    JOIN graduate_profiles gp ON gp.id = tr.graduate_id
    JOIN users u ON u.id = gp.user_id
    JOIN institutions iscl ON iscl.id = gp.institution_id
    LEFT JOIN institutions iemp ON iemp.id = tr.employer_institution_id
  `;
  const params: number[] = [];

  if (user.role === "LULUSAN" && user.graduate_id) {
    sql += " WHERE tr.graduate_id = ?";
    params.push(user.graduate_id);
  } else if (user.role === "GALANGAN" || user.role === "PELABUHAN") {
    sql += " WHERE tr.employer_institution_id = ?";
    params.push(user.institution_id);
  } else if (user.role === "SEKOLAH") {
    sql += " WHERE gp.institution_id = ?";
    params.push(user.institution_id);
  }

  sql += " ORDER BY CASE tr.verification_status WHEN 'SELF_REPORTED' THEN 1 ELSE 2 END, tr.submitted_at DESC";
  const rows = db.prepare(sql).all(...params);

  return NextResponse.json({ responses: rows, employers, viewerRole: user.role });
}

export async function POST(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();

  if (!["LULUSAN", "SEKOLAH"].includes(user.role)) {
    return NextResponse.json(
      {
        error:
          "Pengisian survei tracer hanya dapat dilakukan oleh Lulusan atau Admin Sekolah (BKK) untuk alumni sekolahnya.",
      },
      { status: 403 }
    );
  }

  const body = await req.json();

  let gradId = user.graduate_id;
  if (!gradId && user.role === "SEKOLAH" && body.tracer_token) {
    const g = db
      .prepare("SELECT id, institution_id FROM graduate_profiles WHERE tracer_token = ?")
      .get(String(body.tracer_token).trim()) as { id: number; institution_id: number } | undefined;
    if (!g) {
      return NextResponse.json(
        { error: "Kode tautan alumni tidak ditemukan." },
        { status: 404 }
      );
    }
    if (g.institution_id !== user.institution_id) {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Kode tautan alumni tersebut bukan berasal dari sekolah Anda.",
        },
        { status: 403 }
      );
    }
    gradId = g.id;
  }
  if (!gradId) {
    return NextResponse.json(
      { error: "Masukkan Kode Tautan Alumni sekolah Anda yang valid (mis. TR-SBY-001)." },
      { status: 400 }
    );
  }

  const period = [3, 6, 12, 24].includes(Number(body.period_months)) ? Number(body.period_months) : 6;
  const workStatus = ["BEKERJA", "WIRAUSAHA", "BELUM_BEKERJA"].includes(body.work_status)
    ? body.work_status
    : "BEKERJA";
  const isMatched = body.is_field_matched ? 1 : 0;
  const waitMonths = Number(body.wait_time_months || 2.5);
  const empId = body.employer_institution_id ? Number(body.employer_institution_id) : null;
  let empName = String(body.employer_name_text || "").trim();
  const nib = String(body.business_nib || "").trim();

  if (empId && !empName) {
    const inst = db.prepare("SELECT name FROM institutions WHERE id = ?").get(empId) as
      | { name: string }
      | undefined;
    if (inst) empName = inst.name;
  }

  const res = db
    .prepare(
      `INSERT INTO tracer_responses
       (graduate_id, period_months, work_status, is_field_matched, wait_time_months, employer_institution_id, employer_name_text, business_nib, verification_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SELF_REPORTED')`
    )
    .run(gradId, period, workStatus, isMatched, waitMonths, empId, empName, nib);

  logAudit(db, user.id, user.role, "SUBMIT_TRACER_STUDY", "tracer_responses", Number(res.lastInsertRowid), {
    period_months: period,
    work_status: workStatus,
    from_offline_queue: Boolean(body.from_offline_queue),
  });

  return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid) });
}

export async function PATCH(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();
  const body = await req.json();
  const id = Number(body.id);

  if (!id) {
    return NextResponse.json({ error: "id tracer wajib diisi." }, { status: 400 });
  }

  // 1-Click HRD Verification (US-10)
  if (["GALANGAN", "PELABUHAN"].includes(user.role)) {
    const matched = body.is_field_matched !== undefined ? (body.is_field_matched ? 1 : 0) : null;
    if (matched !== null) {
      db.prepare(
        `UPDATE tracer_responses
         SET verification_status = 'VERIFIED_HRD', is_field_matched = ?, verified_by_user_id = ?, verified_at = datetime('now')
         WHERE id = ? AND employer_institution_id = ?`
      ).run(matched, user.id, id, user.institution_id);
    } else {
      db.prepare(
        `UPDATE tracer_responses
         SET verification_status = 'VERIFIED_HRD', verified_by_user_id = ?, verified_at = datetime('now')
         WHERE id = ? AND employer_institution_id = ?`
      ).run(user.id, id, user.institution_id);
    }
    logAudit(db, user.id, user.role, "VERIFY_TRACER_1CLICK_HRD", "tracer_responses", id, {
      verification_status: "VERIFIED_HRD",
    });
    return NextResponse.json({ ok: true });
  }

  // 10% Sample School Audit (US-10)
  if (["SEKOLAH", "ADMIN"].includes(user.role)) {
    db.prepare(
      `UPDATE tracer_responses
       SET verification_status = 'AUDITED_SCHOOL', verified_by_user_id = ?, verified_at = datetime('now')
       WHERE id = ?`
    ).run(user.id, id);
    logAudit(db, user.id, user.role, "AUDIT_TRACER_SAMPLE_10PCT", "tracer_responses", id, {
      verification_status: "AUDITED_SCHOOL",
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Anda tidak memiliki wewenang verifikasi tracer." }, { status: 403 });
}
