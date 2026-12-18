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

  // Strict RBAC: DISNAKER (Safe Harbor / UU PDP) & LSP_BKI have no access to individual tracer records
  if (!["LULUSAN", "SEKOLAH", "GALANGAN", "PELABUHAN", "ADMIN"].includes(user.role)) {
    return NextResponse.json(
      {
        error:
          "Akses tracer study individual tidak tersedia untuk peran Anda. Pantau angka agregat pada halaman Analitik & Kesenjangan.",
      },
      { status: 403 }
    );
  }

  const employers = db
    .prepare("SELECT id, name, city FROM institutions WHERE type IN ('GALANGAN','PELABUHAN') ORDER BY name ASC")
    .all();

  const schoolGraduates =
    user.role === "SEKOLAH"
      ? db
          .prepare(
            `SELECT gp.id, gp.tracer_token, u.name as full_name, gp.nim_nisn
             FROM graduate_profiles gp
             JOIN users u ON u.id = gp.user_id
             WHERE gp.institution_id = ?
             ORDER BY u.name ASC`
          )
          .all(user.institution_id)
      : [];

  let sql = `
    SELECT tr.*, u.name as graduate_name, gp.nim_nisn, gp.city,
           ${["LULUSAN", "SEKOLAH", "ADMIN"].includes(user.role) ? "gp.tracer_token," : ""}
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

  const ownToken =
    user.role === "LULUSAN" && user.graduate_id
      ? (
          db
            .prepare("SELECT tracer_token FROM graduate_profiles WHERE id = ?")
            .get(user.graduate_id) as { tracer_token: string } | undefined
        )?.tracer_token || ""
      : "";

  return NextResponse.json({
    responses: rows,
    employers,
    schoolGraduates,
    ownToken,
    viewerRole: user.role,
  });
}

export async function POST(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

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
  if (user.role === "SEKOLAH") {
    if (!body.tracer_token) {
      return NextResponse.json(
        { error: "Pilih alumni atau masukkan Kode Tautan Alumni sekolah Anda." },
        { status: 400 }
      );
    }
    const g = db
      .prepare("SELECT id, institution_id FROM graduate_profiles WHERE tracer_token = ?")
      .get(String(body.tracer_token).trim()) as { id: number; institution_id: number } | undefined;
    if (!g) {
      return NextResponse.json({ error: "Kode tautan alumni tidak ditemukan." }, { status: 404 });
    }
    if (g.institution_id !== user.institution_id) {
      return NextResponse.json(
        { error: "Akses ditolak: Kode tautan alumni tersebut bukan berasal dari sekolah Anda." },
        { status: 403 }
      );
    }
    gradId = g.id;
  }

  if (!gradId) {
    return NextResponse.json({ error: "Profil lulusan tidak ditemukan." }, { status: 400 });
  }

  const period = [3, 6, 12, 24].includes(Number(body.period_months)) ? Number(body.period_months) : 6;
  const workStatus = ["BEKERJA", "WIRAUSAHA", "BELUM_BEKERJA"].includes(body.work_status)
    ? body.work_status
    : "BEKERJA";
  const isMatched = body.is_field_matched ? 1 : 0;
  const waitMonths = Math.max(0, Math.min(24, Number(body.wait_time_months || 2.5)));
  const empId = workStatus === "BEKERJA" && body.employer_institution_id ? Number(body.employer_institution_id) : null;
  let empName = String(body.employer_name_text || "").trim();
  const nib = workStatus === "WIRAUSAHA" ? String(body.business_nib || "").trim() : "";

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
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const body = await req.json();
  const id = Number(body.id);

  if (!id) {
    return NextResponse.json({ error: "id tracer wajib diisi." }, { status: 400 });
  }

  const target = db
    .prepare(
      `SELECT tr.id, tr.employer_institution_id, gp.institution_id as school_id
       FROM tracer_responses tr
       JOIN graduate_profiles gp ON gp.id = tr.graduate_id
       WHERE tr.id = ?`
    )
    .get(id) as { id: number; employer_institution_id: number | null; school_id: number } | undefined;

  if (!target) {
    return NextResponse.json({ error: "Laporan tracer tidak ditemukan." }, { status: 404 });
  }

  // 1-Click HRD Verification — strictly for employer referenced in the tracer report
  if (["GALANGAN", "PELABUHAN"].includes(user.role)) {
    if (target.employer_institution_id !== user.institution_id) {
      return NextResponse.json(
        { error: "Akses ditolak: Laporan tracer ini bukan merujuk pada perusahaan Anda." },
        { status: 403 }
      );
    }
    const matched = body.is_field_matched !== undefined ? (body.is_field_matched ? 1 : 0) : null;
    if (matched !== null) {
      db.prepare(
        `UPDATE tracer_responses
         SET verification_status = 'VERIFIED_HRD', is_field_matched = ?, verified_by_user_id = ?, verified_at = datetime('now')
         WHERE id = ?`
      ).run(matched, user.id, id);
    } else {
      db.prepare(
        `UPDATE tracer_responses
         SET verification_status = 'VERIFIED_HRD', verified_by_user_id = ?, verified_at = datetime('now')
         WHERE id = ?`
      ).run(user.id, id);
    }
    logAudit(db, user.id, user.role, "VERIFY_TRACER_1CLICK_HRD", "tracer_responses", id, {
      verification_status: "VERIFIED_HRD",
    });
    return NextResponse.json({ ok: true });
  }

  // 10% Sample School Audit — strictly for the student's own school
  if (user.role === "SEKOLAH") {
    if (target.school_id !== user.institution_id) {
      return NextResponse.json(
        { error: "Akses ditolak: Sekolah hanya dapat mengaudit laporan tracer alumni sekolahnya sendiri." },
        { status: 403 }
      );
    }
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
