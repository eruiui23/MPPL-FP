import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { evaluateMatch } from "@/lib/domain";
import { logAudit } from "@/lib/db";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  const competencies = db
    .prepare("SELECT * FROM competency_standards ORDER BY is_local_tag ASC, code ASC")
    .all() as Array<{ id: number; code: string; name: string; is_local_tag: number }>;
  const compMap = new Map(competencies.map((c) => [c.id, c]));

  const rawVacs = db
    .prepare(
      `SELECT v.*, i.name as company_name, i.type as company_type, i.registration_number as company_nib, i.is_verified as company_verified
       FROM vacancies v
       JOIN institutions i ON i.id = v.institution_id
       ORDER BY v.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  const myApps =
    user.role === "LULUSAN" && user.graduate_id
      ? (db
          .prepare("SELECT * FROM applications WHERE graduate_id = ?")
          .all(user.graduate_id) as Array<Record<string, unknown>>)
      : [];
  const myAppByVac = new Map(myApps.map((a) => [Number(a.vacancy_id), a]));

  const enriched = rawVacs.map((v) => {
    const reqIds: number[] = JSON.parse(String(v.required_competency_ids || "[]"));
    const reqComps = reqIds.map((id) => compMap.get(id)).filter(Boolean);

    let match = null;
    if (user.role === "LULUSAN" && user.graduate_id) {
      match = evaluateMatch(db, user.graduate_id, Number(v.id));
    }

    return {
      ...v,
      required_competencies: reqComps,
      match,
      my_application: myAppByVac.get(Number(v.id)) || null,
    };
  });

  // Sort by highest match score for LULUSAN
  if (user.role === "LULUSAN") {
    enriched.sort((a, b) => (b.match?.score || 0) - (a.match?.score || 0));
  }

  return NextResponse.json({
    vacancies: enriched,
    competencies,
    userRole: user.role,
    userInstitutionVerified: Boolean(user.institution_verified),
  });
}

export async function POST(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();

  if (!["GALANGAN", "PELABUHAN", "ADMIN"].includes(user.role)) {
    return NextResponse.json(
      { error: "Hanya Galangan Kapal atau Operator Pelabuhan yang dapat mempublikasikan lowongan." },
      { status: 403 }
    );
  }

  // US-03 Anti-Fiktif NIB Gate!
  if (user.role !== "ADMIN" && !user.institution_verified) {
    return NextResponse.json(
      {
        error:
          "PUBLIKASI DITOLAK (Anti-Fiktif NIB): Institusi Anda belum terverifikasi NIB oleh Admin Konsorsium.",
      },
      { status: 403 }
    );
  }

  const body = await req.json();
  const title = String(body.title || "").trim();
  const type = body.type === "KERJA" ? "KERJA" : "MAGANG";
  const city = body.city || user.city;
  const reqIds: number[] = Array.isArray(body.required_competency_ids)
    ? body.required_competency_ids.map(Number)
    : [1];
  const requireK3 = body.require_k3_bki ? 1 : 0;
  const shiftWindow = String(body.shift_window || "Non-Peak Shift (Zero Disruption)").trim();
  const quota = Math.max(1, Number(body.quota || 5));

  if (!title) {
    return NextResponse.json({ error: "Judul lowongan wajib diisi." }, { status: 400 });
  }

  const res = db
    .prepare(
      `INSERT INTO vacancies (institution_id, title, type, city, required_competency_ids, require_k3_bki, shift_window, quota, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')`
    )
    .run(user.institution_id, title, type, city, JSON.stringify(reqIds), requireK3, shiftWindow, quota);

  logAudit(db, user.id, user.role, "PUBLISH_VERIFIED_VACANCY", "vacancies", Number(res.lastInsertRowid), {
    title,
    type,
    require_k3_bki: Boolean(requireK3),
  });

  return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid) });
}
