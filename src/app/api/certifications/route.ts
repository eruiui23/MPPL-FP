import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";

const ALLOWED_CERT_TYPES = ["BNSP", "BKI", "K3_MARITIM", "BST"];

export async function GET() {
  const db = ensureSeeded();
  const user = await getSessionUser();

  // Strict RBAC: only LULUSAN (own), SEKOLAH (own students), and LSP_BKI (all for verification)
  if (!["LULUSAN", "SEKOLAH", "LSP_BKI"].includes(user.role)) {
    return NextResponse.json(
      { error: "Portal sertifikasi ini hanya dapat diakses oleh Lulusan, Sekolah, dan Asesor LSP/BKI." },
      { status: 403 }
    );
  }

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

  sql +=
    " ORDER BY CASE c.status WHEN 'PENDING' THEN 1 WHEN 'VERIFIED' THEN 2 WHEN 'EXPIRED' THEN 3 ELSE 4 END, c.id DESC";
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
  const certType = ALLOWED_CERT_TYPES.includes(body.cert_type) ? body.cert_type : "K3_MARITIM";
  const certNumber = String(body.cert_number || "").trim();
  const validUntil = String(body.valid_until || "2028-12-31").trim();

  if (!gradId || !certNumber) {
    return NextResponse.json({ error: "Lulusan dan nomor sertifikat wajib diisi." }, { status: 400 });
  }

  // Anti-IDOR check for SEKOLAH
  if (user.role === "SEKOLAH") {
    const targetGrad = db
      .prepare("SELECT id, institution_id FROM graduate_profiles WHERE id = ?")
      .get(gradId) as { id: number; institution_id: number } | undefined;
    if (!targetGrad || targetGrad.institution_id !== user.institution_id) {
      return NextResponse.json(
        { error: "Akses ditolak: Sekolah hanya dapat mengajukan sertifikat untuk siswa sekolahnya sendiri." },
        { status: 403 }
      );
    }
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

  // Single Authority Verification: ONLY LSP_BKI
  if (user.role !== "LSP_BKI") {
    return NextResponse.json(
      {
        error:
          "Hanya Lembaga Sertifikasi resmi (LSP/BKI) yang berhak mengesahkan atau menolak sertifikat keselamatan.",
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

  const upd = db
    .prepare(
      `UPDATE certifications
       SET status = ?, verified_by_user_id = ?, verified_at = datetime('now')
       WHERE id = ?`
    )
    .run(newStatus, user.id, certId);

  if (upd.changes === 0) {
    return NextResponse.json({ error: "Sertifikat tidak ditemukan." }, { status: 404 });
  }

  logAudit(db, user.id, user.role, "LSP_BKI_VERIFY_CERT", "certifications", certId, {
    new_status: newStatus,
  });

  return NextResponse.json({ ok: true });
}
