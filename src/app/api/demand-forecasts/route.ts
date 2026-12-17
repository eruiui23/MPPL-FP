import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";
import { getAnonymizedDemandGap, K_ANONYMITY_THRESHOLD } from "@/lib/domain";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  const competencies = db
    .prepare("SELECT * FROM competency_standards WHERE is_local_tag = 0 ORDER BY code ASC")
    .all();

  const publicAggregates = getAnonymizedDemandGap(db, "ALL");

  // Strict Tenant Isolation: ONLY GALANGAN / PELABUHAN can view THEIR OWN private demand_forecasts!
  if (!["GALANGAN", "PELABUHAN"].includes(user.role)) {
    return NextResponse.json({
      canInputPrivate: false,
      privacyNotice:
        "ISOLASI TENANT AKTIF: Rincian proyeksi SDM (order book) tiap perusahaan bersifat RAHASIA dan hanya dapat diakses oleh HRD perusahaan pemiliknya. Anda hanya melihat hasil agregat anonim yang lolos k-anonymity >= 5 perusahaan.",
      kThreshold: K_ANONYMITY_THRESHOLD,
      myForecasts: [],
      publicAggregates,
      competencies,
    });
  }

  const myForecasts = db
    .prepare(
      `SELECT d.*, cs.code as competency_code, cs.name as competency_name
       FROM demand_forecasts d
       JOIN competency_standards cs ON cs.id = d.competency_id
       WHERE d.institution_id = ?
       ORDER BY d.updated_at DESC, d.id DESC`
    )
    .all(user.institution_id);

  return NextResponse.json({
    canInputPrivate: true,
    institutionName: user.institution_name,
    privacyNotice:
      "Data yang Anda input disimpan pada partisi privat perusahaan Anda. Pihak lain (termasuk kompetitor & Disnaker) TIDAK pernah melihat angka atau catatan ini; sistem hanya menayangkan agregat jika minimal 5 perusahaan berbeda menginput kompetensi yang sama.",
    kThreshold: K_ANONYMITY_THRESHOLD,
    myForecasts,
    publicAggregates,
    competencies,
  });
}

export async function POST(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();

  if (!["GALANGAN", "PELABUHAN"].includes(user.role)) {
    return NextResponse.json(
      { error: "Hanya Galangan Kapal atau Operator Pelabuhan yang dapat menginput proyeksi tenaga kerja." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const competencyId = Number(body.competency_id);
  const city = body.city || user.city;
  const quarter = String(body.quarter || "2027-Q2").trim();
  const headcount = Number(body.headcount_needed);
  const notes = String(body.notes_private || "").trim();

  if (!competencyId || !headcount || headcount <= 0) {
    return NextResponse.json({ error: "Kompetensi dan jumlah kebutuhan (>0) wajib diisi." }, { status: 400 });
  }

  const res = db
    .prepare(
      `INSERT INTO demand_forecasts (institution_id, competency_id, city, quarter, headcount_needed, notes_private)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(user.institution_id, competencyId, city, quarter, headcount, notes);

  logAudit(db, user.id, user.role, "INPUT_PRIVATE_DEMAND", "demand_forecasts", Number(res.lastInsertRowid), {
    competency_id: competencyId,
    quarter,
    privacy: "TENANT_ISOLATED_K_ANONYMITY",
  });

  return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid) });
}
