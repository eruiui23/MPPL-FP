import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  const competencies = db
    .prepare("SELECT * FROM competency_standards ORDER BY is_local_tag ASC, code ASC")
    .all();

  if (user.role === "DISNAKER") {
    return NextResponse.json({
      restricted: true,
      message:
        "Akses Disnaker dibatasi ke agregat anonim (UU PDP & Safe Harbor). Data pribadi lulusan individual disembunyikan.",
      competencies,
      graduates: [],
    });
  }

  let sql = `
    SELECT gp.*, u.name as full_name, u.email, i.name as school_name
    FROM graduate_profiles gp
    JOIN users u ON u.id = gp.user_id
    JOIN institutions i ON i.id = gp.institution_id
  `;
  const params: Array<string | number> = [];

  if (user.role === "LULUSAN") {
    sql += " WHERE gp.user_id = ?";
    params.push(user.id);
  } else if (user.role === "SEKOLAH") {
    sql += " WHERE gp.institution_id = ?";
    params.push(user.institution_id);
  } else if (user.role === "GALANGAN" || user.role === "PELABUHAN") {
    // UU PDP Consent: industry only sees graduates who opted-in consent_visible = 1
    sql += " WHERE gp.consent_visible = 1";
  }

  sql += " ORDER BY gp.id ASC";
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

  const gradComps = db
    .prepare(
      `SELECT gc.graduate_id, gc.proficiency_level, cs.id as competency_id, cs.code, cs.name, cs.is_local_tag
       FROM graduate_competencies gc
       JOIN competency_standards cs ON cs.id = gc.competency_id`
    )
    .all() as Array<Record<string, unknown>>;

  const certs = db
    .prepare("SELECT id, graduate_id, cert_type, cert_number, valid_until, status FROM certifications")
    .all() as Array<Record<string, unknown>>;

  const enriched = rows.map((g) => ({
    ...g,
    competencies: gradComps.filter((c) => c.graduate_id === g.id),
    certifications: certs.filter((c) => c.graduate_id === g.id),
  }));

  return NextResponse.json({ restricted: false, competencies, graduates: enriched });
}

export async function POST(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();
  if (!["LULUSAN", "SEKOLAH", "ADMIN"].includes(user.role)) {
    return NextResponse.json(
      { error: "Hanya Lulusan, Admin Sekolah, atau Admin Konsorsium yang boleh memperbarui profil kompetensi." },
      { status: 403 }
    );
  }

  const body = await req.json();

  // Action 1: Toggle UU PDP Consent or Add Competency to existing graduate
  if (body.action === "toggle_consent") {
    const gradId = Number(body.graduate_id);
    const consent = body.consent_visible ? 1 : 0;
    db.prepare("UPDATE graduate_profiles SET consent_visible = ? WHERE id = ?").run(consent, gradId);
    logAudit(db, user.id, user.role, "UPDATE_PDP_CONSENT", "graduate_profiles", gradId, {
      consent_visible: Boolean(consent),
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "add_competency") {
    const gradId = Number(body.graduate_id);
    const compId = Number(body.competency_id);
    const level = body.proficiency_level || "MENENGAH";
    db.prepare(
      `INSERT INTO graduate_competencies (graduate_id, competency_id, proficiency_level)
       VALUES (?, ?, ?)
       ON CONFLICT(graduate_id, competency_id) DO UPDATE SET proficiency_level = excluded.proficiency_level`
    ).run(gradId, compId, level);
    logAudit(db, user.id, user.role, "ADD_GRADUATE_COMPETENCY", "graduate_competencies", gradId, {
      competency_id: compId,
      level,
    });
    return NextResponse.json({ ok: true });
  }

  // Action 2: Bulk CSV Import (US-08)
  if (body.action === "import_csv") {
    if (!["SEKOLAH", "ADMIN"].includes(user.role)) {
      return NextResponse.json({ error: "Impor CSV hanya tersedia untuk role SEKOLAH atau ADMIN." }, { status: 403 });
    }
    const csvText: string = String(body.csvText || "").trim();
    if (!csvText) {
      return NextResponse.json({ error: "Isi CSV kosong." }, { status: 400 });
    }

    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return NextResponse.json({ error: "CSV harus berisi header dan minimal 1 baris data." }, { status: 400 });
    }

    const compRows = db
      .prepare("SELECT id, code FROM competency_standards")
      .all() as Array<{ id: number; code: string }>;
    const compByCode = new Map(compRows.map((c) => [c.code.toUpperCase(), c.id]));

    let imported = 0;
    const errors: Array<{ row: number; reason: string }> = [];

    for (let idx = 1; idx < lines.length; idx++) {
      const cols = lines[idx].split(",").map((c) => c.trim());
      if (cols.length < 6) {
        errors.push({ row: idx + 1, reason: "Jumlah kolom kurang dari 6 (wajib: nama,nim_nisn,jurusan,tahun_lulus,kota,kode_skkni)" });
        continue;
      }
      const [name, nim, major, yearStr, city, skkniCodes] = cols;
      const year = Number(yearStr);
      if (!name || !nim || !major || Number.isNaN(year)) {
        errors.push({ row: idx + 1, reason: "Field nama/NIM/jurusan/tahun lulus tidak valid." });
        continue;
      }
      if (!["Surabaya", "Gresik", "Batam"].includes(city)) {
        errors.push({ row: idx + 1, reason: `Kota '${city}' di luar lokasi pilot (Surabaya, Gresik, Batam).` });
        continue;
      }

      const codes = skkniCodes
        .split(";")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);
      const invalidCodes = codes.filter((c) => !compByCode.has(c));
      if (codes.length === 0 || invalidCodes.length > 0) {
        errors.push({
          row: idx + 1,
          reason: `Kode SKKNI/Tag tidak ditemukan di katalog: ${invalidCodes.join(", ") || "(kosong)"}`,
        });
        continue;
      }

      const existing = db
        .prepare("SELECT id FROM graduate_profiles WHERE nim_nisn = ?")
        .get(nim) as { id: number } | undefined;
      if (existing) {
        errors.push({ row: idx + 1, reason: `NIM/NISN '${nim}' sudah terdaftar (mencegah duplikasi).` });
        continue;
      }

      const email = `csv.${nim.toLowerCase().replace(/[^a-z0-9]/g, "")}@maritim.id`;
      const uRes = db
        .prepare(
          `INSERT INTO users (name, email, password_hash, role, institution_id, city, is_demo_account)
           VALUES (?, ?, 'demo123', 'LULUSAN', ?, ?, 0)`
        )
        .run(name, email, user.institution_id, city);
      const newUserId = Number(uRes.lastInsertRowid);
      const token = `TR-CSV-${nim}`;
      const gRes = db
        .prepare(
          `INSERT INTO graduate_profiles (user_id, institution_id, nim_nisn, major, graduation_year, phone_wa, city, consent_visible, tracer_token)
           VALUES (?, ?, ?, ?, ?, '081200000000', ?, 1, ?)`
        )
        .run(newUserId, user.institution_id, nim, major, year, city, token);
      const newGradId = Number(gRes.lastInsertRowid);

      for (const code of codes) {
        db.prepare(
          `INSERT OR IGNORE INTO graduate_competencies (graduate_id, competency_id, proficiency_level)
           VALUES (?, ?, 'MENENGAH')`
        ).run(newGradId, compByCode.get(code)!);
      }
      imported++;
    }

    logAudit(db, user.id, user.role, "IMPORT_GRADUATES_CSV", "graduate_profiles", user.institution_id, {
      imported,
      error_count: errors.length,
    });

    return NextResponse.json({ ok: true, imported, errors });
  }

  return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
}
