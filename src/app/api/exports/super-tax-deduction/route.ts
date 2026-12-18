import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";

export async function GET(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  // Strict RBAC: ONLY GALANGAN, PELABUHAN, SEKOLAH, or ADMIN can export internship records (prevent PII leak)
  if (!["GALANGAN", "PELABUHAN", "SEKOLAH", "ADMIN"].includes(user.role)) {
    return NextResponse.json(
      {
        error:
          "Ekspor rekap bukti magang PP No. 45/2019 hanya tersedia untuk Mitra Industri, Sekolah, atau Sekretariat Konsorsium.",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") || "csv";

  let sql = `
    SELECT a.id as app_id, ic.name as perusahaan, ic.registration_number as nib_perusahaan,
           ic.city as kota, v.title as program_magang, u.name as nama_peserta,
           gp.nim_nisn, iscl.name as asal_lembaga_vokasi, gp.major as jurusan,
           a.internship_hours as total_jam_magang, a.k3_gate_passed, a.school_validated,
           a.updated_at as tanggal_selesai
    FROM applications a
    JOIN vacancies v ON v.id = a.vacancy_id
    JOIN institutions ic ON ic.id = v.institution_id
    JOIN graduate_profiles gp ON gp.id = a.graduate_id
    JOIN users u ON u.id = gp.user_id
    JOIN institutions iscl ON iscl.id = gp.institution_id
    WHERE a.status = 'COMPLETED'
  `;
  const params: number[] = [];

  if (user.role === "GALANGAN" || user.role === "PELABUHAN") {
    sql += " AND v.institution_id = ?";
    params.push(user.institution_id);
  } else if (user.role === "SEKOLAH") {
    sql += " AND gp.institution_id = ?";
    params.push(user.institution_id);
  }

  sql += " ORDER BY a.id ASC";
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

  logAudit(db, user.id, user.role, "EXPORT_SUPER_TAX_DEDUCTION", "applications", user.institution_id, {
    regulation: "PP_45_2019",
    row_count: rows.length,
    format,
  });

  if (format === "json") {
    return NextResponse.json({
      regulation: "PP No. 45 Tahun 2019 — Super Tax Deduction Kegiatan Vokasi",
      generatedAt: new Date().toISOString(),
      institution: user.institution_name,
      rows,
    });
  }

  const headers = [
    "ID_Audit_Magang",
    "Perusahaan_Mitra",
    "NIB_Perusahaan",
    "Kota",
    "Program_Magang",
    "Nama_Peserta",
    "NIM_NISN",
    "Asal_SMK_Kampus",
    "Jurusan",
    "Total_Jam_Magang",
    "Kepatuhan_K3_BKI",
    "Validasi_Sekolah",
    "Tanggal_Selesai",
  ];
  const csvLines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        `STD-PP45-${r.app_id}`,
        `"${r.perusahaan}"`,
        r.nib_perusahaan,
        r.kota,
        `"${r.program_magang}"`,
        `"${r.nama_peserta}"`,
        r.nim_nisn,
        `"${r.asal_lembaga_vokasi}"`,
        `"${r.jurusan}"`,
        r.total_jam_magang,
        r.k3_gate_passed ? "LULUS_VERIFIED" : "TIDAK_WAJIB",
        r.school_validated ? "TERVALIDASI" : "MENUNGGU",
        r.tanggal_selesai,
      ].join(",")
    ),
  ];

  return new NextResponse(csvLines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="Rekap_Super_Tax_Deduction_PP45_MaritimTerampil.csv"',
    },
  });
}
