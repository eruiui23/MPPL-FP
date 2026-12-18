import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getAnonymizedDemandGap, getMovMetrics, K_ANONYMITY_THRESHOLD } from "@/lib/domain";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const rawCity = searchParams.get("city") || "ALL";
  const city = ["ALL", "Surabaya", "Gresik", "Batam"].includes(rawCity) ? rawCity : "ALL";

  const mov = getMovMetrics(db, city);
  const demandGap = getAnonymizedDemandGap(db, city);

  const citySummary = ["Surabaya", "Gresik", "Batam"].map((c) => {
    const grads = (
      db.prepare("SELECT COUNT(*) as n FROM graduate_profiles WHERE city = ?").get(c) as { n: number }
    ).n;
    const vacs = (
      db.prepare("SELECT COUNT(*) as n FROM vacancies WHERE city = ? AND status = 'OPEN'").get(c) as {
        n: number;
      }
    ).n;
    const verifiedCerts = (
      db
        .prepare(
          `SELECT COUNT(*) as n FROM certifications cert
           JOIN graduate_profiles gp ON gp.id = cert.graduate_id
           WHERE gp.city = ? AND cert.status = 'VERIFIED'`
        )
        .get(c) as { n: number }
    ).n;
    return { city: c, graduates: grads, openVacancies: vacs, verifiedCerts };
  });

  return NextResponse.json({
    city,
    viewerRole: user.role,
    safeHarborPolicy:
      "SAFE HARBOR AKTIF: Data disajikan secara agregat untuk penyelarasan kurikulum dan dukungan pelatihan. Tidak menampilkan pemeringkatan negatif/hukuman antar-SMK atau kampus.",
    kAnonymityThreshold: K_ANONYMITY_THRESHOLD,
    mov,
    demandGap,
    citySummary,
  });
}
