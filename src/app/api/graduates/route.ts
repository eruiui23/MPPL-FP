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

  // Strict RBAC + UU PDP: DISNAKER is blocked from individual graduate PII
  if (user.role === "DISNAKER") {
    return NextResponse.json(
      {
        error:
          "Akses Disnaker dibatasi ke agregat anonim pada Analitik & Kesenjangan (UU PDP & Safe Harbor).",
      },
      { status: 403 }
    );
  }

  const competencies = db
    .prepare("SELECT * FROM competency_standards ORDER BY is_local_tag ASC, code ASC")
    .all();

  const canSeePrivateContact = ["LULUSAN", "SEKOLAH", "ADMIN"].includes(user.role);

  let sql = `
    SELECT gp.id, gp.user_id, gp.institution_id, gp.nim_nisn, gp.major,
           gp.graduation_year, gp.city, gp.consent_visible,
           ${canSeePrivateContact ? "gp.phone_wa, gp.tracer_token, u.email," : ""}
           u.name as full_name, i.name as school_name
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
    // UU PDP Consent: industry only sees graduates who explicitly opted-in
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
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  if (!["LULUSAN", "SEKOLAH"].includes(user.role)) {
    return NextResponse.json(
      { error: "Hanya Lulusan (profil sendiri) atau Admin Sekolah (siswa sekolahnya) yang boleh memperbarui profil kompetensi." },
      { status: 403 }
    );
  }

  const body = await req.json();

  // Action 1: Toggle UU PDP Consent — STRICTLY data subject (LULUSAN) for their OWN profile only!
  if (body.action === "toggle_consent") {
    if (user.role !== "LULUSAN" || !user.graduate_id) {
      return NextResponse.json(
        {
          error:
            "Sesuai UU PDP No. 27/2022, persetujuan keterbukaan data pribadi hanya dapat diubah oleh Lulusan pemilik profil.",
        },
        { status: 403 }
      );
    }
    const requestedGradId = Number(body.graduate_id);
    if (requestedGradId && requestedGradId !== user.graduate_id) {
      return NextResponse.json(
        { error: "Akses ditolak: Anda hanya dapat mengubah preferensi privasi milik Anda sendiri." },
        { status: 403 }
      );
    }
    const consent = body.consent_visible ? 1 : 0;
    db.prepare("UPDATE graduate_profiles SET consent_visible = ? WHERE id = ?").run(
      consent,
      user.graduate_id
    );
    logAudit(db, user.id, user.role, "UPDATE_PDP_CONSENT", "graduate_profiles", user.graduate_id, {
      consent_visible: Boolean(consent),
    });
    return NextResponse.json({ ok: true });
  }

  // Action 2: Add Competency — STRICT ownership checks (anti-IDOR)
  if (body.action === "add_competency") {
    const gradId = user.role === "LULUSAN" ? user.graduate_id : Number(body.graduate_id);
    const compId = Number(body.competency_id);
    const level = ["DASAR", "MENENGAH", "MAHIR"].includes(body.proficiency_level)
      ? body.proficiency_level
      : "MENENGAH";

    if (!gradId || !compId) {
      return NextResponse.json({ error: "Lulusan dan kompetensi wajib diisi." }, { status: 400 });
    }

    if (user.role === "LULUSAN" && Number(body.graduate_id) && Number(body.graduate_id) !== user.graduate_id) {
      return NextResponse.json(
        { error: "Akses ditolak: Lulusan hanya dapat mengubah kompetensi profil miliknya sendiri." },
        { status: 403 }
      );
    }

    const targetGrad = db
      .prepare("SELECT id, institution_id FROM graduate_profiles WHERE id = ?")
      .get(gradId) as { id: number; institution_id: number } | undefined;
    if (!targetGrad) {
      return NextResponse.json({ error: "Profil lulusan tidak ditemukan." }, { status: 404 });
    }

    if (user.role === "SEKOLAH" && targetGrad.institution_id !== user.institution_id) {
      return NextResponse.json(
        { error: "Akses ditolak: Sekolah hanya dapat memperbarui kompetensi siswa sekolahnya sendiri." },
        { status: 403 }
      );
    }

    const compExists = db
      .prepare("SELECT id FROM competency_standards WHERE id = ?")
      .get(compId) as { id: number } | undefined;
    if (!compExists) {
      return NextResponse.json({ error: "Standar kompetensi tidak valid." }, { status: 400 });
    }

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

  // Action 3: Bulk CSV Import — STRICTLY SEKOLAH (each school imports its own students)
  if (body.action === "import_csv") {
    if (user.role !== "SEKOLAH") {
      return NextResponse.json(
        { error: "Impor massal CSV hanya tersedia untuk akun SMK / Kampus Vokasi (role SEKOLAH)." },
        { status: 403 }
      );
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
        errors.push({
          row: idx + 1,
          reason: "Jumlah kolom kurang dari 6 (wajib: nama,nim_nisn,jurusan,tahun_lulus,kota,kode_skkni)",
        });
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
