import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  let sql = `
    SELECT c.*, u.name as graduate_name, gp.nim_nisn, gp.city, iscl.name as school_name,
           ilsp.name as issuer_name
    FROM certifications c
    JOIN graduate_profiles gp ON gp.id = c.graduate_id
    JOIN users u ON u.id = gp.user_id
    JOIN institutions iscl ON iscl.id = gp.institution_id
    JOIN institutions ilsp ON ilsp.id = c.issuer_institution_id
  `;
  const params: number[] = [];

  if (user.role === "LULUSAN" && user.graduate_id) {
    sql += " WHERE c.graduate_id = ?";
    params.push(user.graduate_id);
  } else if (user.role === "SEKOLAH") {
    sql += " WHERE gp.institution_id = ?";
    params.push(user.institution_id);
  }

  sql += " ORDER BY CASE c.status WHEN 'PENDING' THEN 1 WHEN 'VERIFIED' THEN 2 WHEN 'EXPIRED' THEN 3 ELSE 4 END, c.id DESC";
  const rows = db.prepare(sql).all(...params);
  return NextResponse.json({ certifications: rows, canVerify: user.role === "LSP_BKI" });
}

export async function POST(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();

  if (!["LULUSAN", "SEKOLAH"].includes(user.role)) {
    return NextResponse.json(
      { error: "Hanya Lulusan atau Admin Sekolah yang dapat mengajukan klaim sertifikat." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const gradId = user.role === "LULUSAN" ? user.graduate_id : Number(body.graduate_id);
  const certType = body.cert_type || "K3_MARITIM";
  const certNumber = String(body.cert_number || "").trim();
  const validUntil = String(body.valid_until || "2028-12-31").trim();

  if (!gradId || !certNumber) {
    return NextResponse.json({ error: "Nomor sertifikat wajib diisi." }, { status: 400 });
  }

  const lsp = db.prepare("SELECT id FROM institutions WHERE type = 'LSP_BKI' LIMIT 1").get() as {
    id: number;
  };
  const today = new Date().toISOString().slice(0, 10);

  const res = db
    .prepare(
      `INSERT INTO certifications (graduate_id, issuer_institution_id, cert_type, cert_number, issued_date, valid_until, status)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`
    )
    .run(gradId, lsp.id, certType, certNumber, today, validUntil);

  logAudit(db, user.id, user.role, "SUBMIT_CERTIFICATION_CLAIM", "certifications", Number(res.lastInsertRowid), {
    cert_type: certType,
    cert_number: certNumber,
  });

  return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid) });
}

export async function PATCH(req: Request) {
  const db = ensureSeeded();
  const user = await getSessionUser();

  // US-05 Single Authority Verification: ONLY LSP_BKI!
  if (user.role !== "LSP_BKI") {
    return NextResponse.json(
      {
        error:
          "SINGLE AUTHORITY VIOLATION: Hanya Lembaga Sertifikasi resmi (role LSP_BKI) yang berhak memverifikasi atau menolak sertifikat SKKNI/BKI/K3.",
      },
      { status: 403 }
    );
  }

  const body = await req.json();
  const certId = Number(body.id);
  const newStatus = body.status;
  if (!certId || !["VERIFIED", "REJECTED", "EXPIRED"].includes(newStatus)) {
    return NextResponse.json({ error: "Parameter verifikasi tidak valid." }, { status: 400 });
  }

  db.prepare(
    `UPDATE certifications
     SET status = ?, verified_by_user_id = ?, verified_at = datetime('now')
     WHERE id = ?`
  ).run(newStatus, user.id, certId);

  logAudit(db, user.id, user.role, "LSP_BKI_VERIFY_CERT", "certifications", certId, {
    new_status: newStatus,
  });

  return NextResponse.json({ ok: true });
}
