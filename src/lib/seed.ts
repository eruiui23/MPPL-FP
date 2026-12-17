import { DatabaseSync } from "node:sqlite";
import { getDb, logAudit } from "./db";

export function ensureSeeded(forceReset = false): DatabaseSync {
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) as cnt FROM institutions").get() as { cnt: number };
  if (row.cnt > 0 && !forceReset) {
    return db;
  }

  if (forceReset) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DELETE FROM audit_logs;
      DELETE FROM tracer_responses;
      DELETE FROM applications;
      DELETE FROM vacancies;
      DELETE FROM demand_forecasts;
      DELETE FROM certifications;
      DELETE FROM graduate_competencies;
      DELETE FROM graduate_profiles;
      DELETE FROM competency_standards;
      DELETE FROM users;
      DELETE FROM institutions;
      DELETE FROM sqlite_sequence;
      PRAGMA foreign_keys = ON;
    `);
  }

  // 1. Institutions (16 representative pilot entities across Surabaya, Gresik, Batam)
  const instStmt = db.prepare(
    `INSERT INTO institutions (name, type, city, registration_number, is_verified) VALUES (?, ?, ?, ?, ?)`
  );
  const institutionsData: Array<[string, string, string, string, number]> = [
    ["SMKN 3 Surabaya (Perkapalan)", "SMK", "Surabaya", "NPSN-20532205", 1], // 1
    ["SMK Perkapalan Gresik", "SMK", "Gresik", "NPSN-20500418", 1], // 2
    ["SMKN 1 Batam (Kemaritiman)", "SMK", "Batam", "NPSN-11000342", 1], // 3
    ["Politeknik Perkapalan Negeri Surabaya (PPNS)", "KAMPUS", "Surabaya", "PTV-005012", 1], // 4
    ["Politeknik Negeri Batam", "KAMPUS", "Batam", "PTV-005039", 1], // 5
    ["PT Galangan Nusantara Surabaya", "GALANGAN", "Surabaya", "NIB-8120102948101", 1], // 6
    ["PT Dok & Perkapalan Jatim", "GALANGAN", "Surabaya", "NIB-8120102948102", 1], // 7
    ["PT Dockyard Gresik Mandiri", "GALANGAN", "Gresik", "NIB-8120102948201", 1], // 8
    ["PT Samudra Shipyard Gresik", "GALANGAN", "Gresik", "NIB-8120102948202", 1], // 9
    ["PT Batam Marine Shipyard", "GALANGAN", "Batam", "NIB-8120102948301", 1], // 10
    ["PT Kepri Offshore & Dock", "GALANGAN", "Batam", "NIB-8120102948302", 1], // 11
    ["CV Galangan Pesisir Baru (Belum Verifikasi NIB)", "GALANGAN", "Gresik", "NIB-PENDING-9901", 0], // 12
    ["PT Pelabuhan Nusantara Surabaya", "PELABUHAN", "Surabaya", "NIB-8120102949101", 1], // 13
    ["PT Terminal Maritim Batam", "PELABUHAN", "Batam", "NIB-8120102949301", 1], // 14
    ["LSP Perkapalan & BKI Regional Jatim–Kepri", "LSP_BKI", "Surabaya", "LSP-BNSP-0412-BKI", 1], // 15
    ["Dinas Tenaga Kerja Koordinator Pilot Maritim", "DISNAKER", "Surabaya", "GOV-DISNAKER-JK01", 1], // 16
    ["Sekretariat Konsorsium MaritimTerampil", "KONSORSIUM", "Surabaya", "KONS-MT-2026", 1], // 17
  ];
  for (const r of institutionsData) instStmt.run(...r);

  // 2. Demo Role Users (7 primary demo-switchable accounts + 11 extra graduates)
  const userStmt = db.prepare(
    `INSERT INTO users (name, email, password_hash, role, institution_id, city, is_demo_account) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const demoUsers: Array<[string, string, string, string, number, string, number]> = [
    ["Budi Santoso (Lulusan SMKN 3 Sby)", "budi.lulusan@maritim.id", "demo123", "LULUSAN", 1, "Surabaya", 1], // 1
    ["Ibu Rina Kartika (Admin SMKN 3 Sby)", "rina.smk@maritim.id", "demo123", "SEKOLAH", 1, "Surabaya", 1], // 2
    ["Pak Hendra Wijaya (HRD PT Galangan Nusantara)", "hendra.galangan@maritim.id", "demo123", "GALANGAN", 6, "Surabaya", 1], // 3
    ["Pak Arman Hakim (Ops PT Pelabuhan Nusantara)", "arman.pelabuhan@maritim.id", "demo123", "PELABUHAN", 13, "Surabaya", 1], // 4
    ["Ir. Dedi Pratama (Asesor LSP/BKI)", "dedi.lspbki@maritim.id", "demo123", "LSP_BKI", 15, "Surabaya", 1], // 5
    ["Dra. Ratna Dewi (Disnaker Koordinator)", "ratna.disnaker@maritim.id", "demo123", "DISNAKER", 16, "Surabaya", 1], // 6
    ["Surya Mahendra (Admin Konsorsium)", "admin@maritim.id", "demo123", "ADMIN", 17, "Surabaya", 1], // 7
    // Extra graduates for rich pilot data across Surabaya, Gresik, Batam
    ["Siti Rahmawati", "siti.ppns@maritim.id", "demo123", "LULUSAN", 4, "Surabaya", 0], // 8
    ["Dimas Prasetyo", "dimas.gresik@maritim.id", "demo123", "LULUSAN", 2, "Gresik", 0], // 9
    ["Fajar Nugroho", "fajar.batam@maritim.id", "demo123", "LULUSAN", 3, "Batam", 0], // 10
    ["Nadia Putri Lestari", "nadia.polibatam@maritim.id", "demo123", "LULUSAN", 5, "Batam", 0], // 11
    ["Rizky Ramadhan", "rizky.smk3@maritim.id", "demo123", "LULUSAN", 1, "Surabaya", 0], // 12
    ["Agus Setiawan", "agus.gresik@maritim.id", "demo123", "LULUSAN", 2, "Gresik", 0], // 13
    ["Wahyu Hidayat", "wahyu.ppns@maritim.id", "demo123", "LULUSAN", 4, "Surabaya", 0], // 14
    ["Putri Maharani", "putri.batam@maritim.id", "demo123", "LULUSAN", 3, "Batam", 0], // 15
    ["Andi Kurniawan", "andi.polibatam@maritim.id", "demo123", "LULUSAN", 5, "Batam", 0], // 16
    ["Taufik Ismail", "taufik.smk3@maritim.id", "demo123", "LULUSAN", 1, "Surabaya", 0], // 17
    ["Bayu Saputra", "bayu.gresik@maritim.id", "demo123", "LULUSAN", 2, "Gresik", 0], // 18
    // Demo account #8: Unverified NIB shipyard to demonstrate US-03 Anti-Fiktif NIB rejection
    ["Pak Eko Santoso (CV Galangan Pesisir — Belum Verified NIB)", "eko.belumnib@maritim.id", "demo123", "GALANGAN", 12, "Gresik", 1], // 19
  ];
  for (const u of demoUsers) userStmt.run(...u);

  // 3. Competency Standards (SKKNI/BKI core + Local shipyard tags)
  const compStmt = db.prepare(
    `INSERT INTO competency_standards (code, name, category, is_local_tag) VALUES (?, ?, ?, ?)`
  );
  const comps: Array<[string, string, string, number]> = [
    ["C.301110.012", "Pengelasan SMAW 3G/4G Lambung Kapal", "Pengelasan", 0], // 1
    ["C.301120.004", "Pipe Fitter & Konstruksi Lambung Baja", "Konstruksi Lambung", 0], // 2
    ["M.711000.008", "Operator Crane & Bongkar Muat K3 Pelabuhan", "Navigasi & Pelabuhan", 0], // 3
    ["C.301130.015", "Kelistrikan Kapal & Otomasi Panel Maritim", "Permesinan & Kelistrikan", 0], // 4
    ["C.301150.021", "Teknisi Propulsi LNG & Sistem Khusus", "Permesinan & Kelistrikan", 0], // 5
    ["C.301140.009", "CNC Marine Milling & CAD Lambung", "Konstruksi Lambung", 0], // 6
    ["LOKAL-GAL-01", "Tag Lokal: Docking & Sandblasting Lambung", "Tag Ekstensi Galangan", 1], // 7
    ["LOKAL-PEL-02", "Tag Lokal: Tally Kontainer & Yard Shift", "Tag Ekstensi Pelabuhan", 1], // 8
  ];
  for (const c of comps) compStmt.run(...c);

  // 4. Graduate Profiles (12 graduates across 5 schools in 3 cities)
  const gradStmt = db.prepare(
    `INSERT INTO graduate_profiles (user_id, institution_id, nim_nisn, major, graduation_year, phone_wa, city, consent_visible, tracer_token)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const grads: Array<[number, number, string, string, number, string, string, number, string]> = [
    [1, 1, "00531001", "Teknik Pengelasan Kapal", 2026, "081234560001", "Surabaya", 1, "TR-SBY-001"], // 1 (Budi - Demo!)
    [8, 4, "0422040012", "D4 Teknik Bangunan Kapal", 2026, "081234560002", "Surabaya", 1, "TR-SBY-002"], // 2
    [9, 2, "00532003", "Teknik Konstruksi Kapal Baja", 2026, "081234560003", "Gresik", 1, "TR-GRS-003"], // 3
    [10, 3, "00533004", "Teknik Pengelasan Maritim", 2026, "081234560004", "Batam", 1, "TR-BTM-004"], // 4
    [11, 5, "322210005", "D3 Teknik Perawatan Kapal", 2026, "081234560005", "Batam", 1, "TR-BTM-005"], // 5
    [12, 1, "00531006", "Teknik Instalasi Pemesinan Kapal", 2025, "081234560006", "Surabaya", 1, "TR-SBY-006"], // 6
    [13, 2, "00532007", "Teknik Pengelasan Kapal", 2025, "081234560007", "Gresik", 1, "TR-GRS-007"], // 7
    [14, 4, "0421040008", "D4 Teknik Kelistrikan Kapal", 2025, "081234560008", "Surabaya", 1, "TR-SBY-008"], // 8
    [15, 3, "00533009", "Operasional Pelabuhan & Logistik", 2025, "081234560009", "Batam", 1, "TR-BTM-009"], // 9
    [16, 5, "322200010", "D4 Teknik Mesin Maritim", 2025, "081234560010", "Batam", 0, "TR-BTM-010"], // 10 (consent_visible=0!)
    [17, 1, "00531011", "Teknik Pengelasan Kapal", 2025, "081234560011", "Surabaya", 1, "TR-SBY-011"], // 11
    [18, 2, "00532012", "Teknik Konstruksi Kapal Baja", 2025, "081234560012", "Gresik", 1, "TR-GRS-012"], // 12
  ];
  for (const g of grads) gradStmt.run(...g);

  // 5. Graduate Competencies
  const gcStmt = db.prepare(
    `INSERT INTO graduate_competencies (graduate_id, competency_id, proficiency_level) VALUES (?, ?, ?)`
  );
  const gcs: Array<[number, number, string]> = [
    [1, 1, "MAHIR"], [1, 7, "MENENGAH"], [1, 3, "MENENGAH"], // Budi matches welder & port crane!
    [2, 2, "MAHIR"], [2, 6, "MAHIR"], [2, 7, "MENENGAH"],
    [3, 2, "MAHIR"], [3, 1, "MENENGAH"],
    [4, 1, "MAHIR"], [4, 7, "MAHIR"],
    [5, 4, "MAHIR"], [5, 5, "MENENGAH"],
    [6, 1, "MENENGAH"], [6, 2, "MENENGAH"],
    [7, 1, "MAHIR"], [7, 7, "MENENGAH"],
    [8, 4, "MAHIR"], [8, 3, "MENENGAH"],
    [9, 3, "MAHIR"], [9, 8, "MAHIR"],
    [10, 5, "MAHIR"], [10, 4, "MAHIR"],
    [11, 1, "MAHIR"], [11, 2, "MENENGAH"],
    [12, 2, "MAHIR"], [12, 7, "MENENGAH"],
  ];
  for (const gc of gcs) gcStmt.run(...gc);

  // 6. Certifications (Note: Budi Santoso has PENDING K3_MARITIM so Safety Gate blocks him initially!)
  const certStmt = db.prepare(
    `INSERT INTO certifications (graduate_id, issuer_institution_id, cert_type, cert_number, issued_date, valid_until, status, verified_by_user_id, verified_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const certs: Array<[number, number, string, string, string, string, string, number | null, string | null]> = [
    [1, 15, "K3_MARITIM", "BKI-K3-2026-0812", "2026-11-20", "2028-11-20", "PENDING", null, null], // Budi: PENDING -> demo Safety Gate!
    [1, 15, "BNSP", "BNSP-WLD-2024-0102", "2024-06-01", "2026-06-01", "EXPIRED", 5, "2024-06-05 09:00:00"], // Budi's old expired cert
    [2, 15, "BKI", "BKI-HULL-2026-0211", "2026-03-10", "2029-03-10", "VERIFIED", 5, "2026-03-12 10:15:00"],
    [3, 15, "K3_MARITIM", "BKI-K3-2026-0318", "2026-05-01", "2028-05-01", "VERIFIED", 5, "2026-05-03 11:00:00"],
    [4, 15, "BKI", "BKI-WLD-2026-0419", "2026-07-15", "2029-07-15", "VERIFIED", 5, "2026-07-18 14:20:00"],
    [5, 15, "K3_MARITIM", "BKI-K3-2026-0522", "2026-08-01", "2028-08-01", "PENDING", null, null],
    [6, 15, "BNSP", "BNSP-WLD-2025-0601", "2025-09-01", "2028-09-01", "VERIFIED", 5, "2025-09-05 08:30:00"],
    [7, 15, "K3_MARITIM", "BKI-K3-2025-0714", "2025-10-01", "2027-10-01", "VERIFIED", 5, "2025-10-02 13:00:00"],
    [8, 15, "BKI", "BKI-ELC-2025-0819", "2025-11-01", "2028-11-01", "VERIFIED", 5, "2025-11-04 09:45:00"],
    [9, 15, "BST", "BST-PEL-2025-0905", "2025-12-01", "2028-12-01", "VERIFIED", 5, "2025-12-03 15:10:00"],
    [11, 15, "K3_MARITIM", "BKI-K3-2025-1102", "2025-08-10", "2027-08-10", "VERIFIED", 5, "2025-08-12 10:00:00"],
    [12, 15, "K3_MARITIM", "BKI-K3-2024-1208", "2024-02-01", "2026-02-01", "EXPIRED", 5, "2024-02-05 11:00:00"],
  ];
  for (const c of certs) certStmt.run(...c);

  // 7. Demand Forecasts (PRIVAT per perusahaan — engineered to showcase k-anonymity >= 5!)
  const demStmt = db.prepare(
    `INSERT INTO demand_forecasts (institution_id, competency_id, city, quarter, headcount_needed, notes_private)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const demands: Array<[number, number, string, string, number, string]> = [
    // Comp 1 (SMAW 3G): 6 distinct companies -> PASSES k-anonymity (>= 5)!
    [6, 1, "Surabaya", "2027-Q1", 24, "Kontrak reparasi 2 kapal tanker Pertamina (RAHASIA)"],
    [7, 1, "Surabaya", "2027-Q1", 18, "Proyek kapal perintis Kemenhub batch 2"],
    [8, 1, "Gresik", "2027-Q1", 15, "Order tugboat 2x2400 HP"],
    [9, 1, "Gresik", "2027-Q1", 12, "Docking kapal curah triwulan 1"],
    [10, 1, "Batam", "2027-Q1", 32, "Sub-kontrak offshore barge Singapura"],
    [11, 1, "Batam", "2027-Q1", 20, "Fabrikasi rig deck modul B"],

    // Comp 2 (Pipe Fitter): 5 distinct companies -> PASSES k-anonymity (>= 5)!
    [6, 2, "Surabaya", "2027-Q1", 16, "Instalasi pipa ballast lambung baru"],
    [7, 2, "Surabaya", "2027-Q1", 14, "Refit sistem pemipaan kapal niaga"],
    [8, 2, "Gresik", "2027-Q1", 10, "Konstruksi blok lambung kapal tongkang"],
    [10, 2, "Batam", "2027-Q1", 22, "Pipa tekanan tinggi FPSO"],
    [11, 2, "Batam", "2027-Q1", 14, "Perluasan jalur piping dock 3"],

    // Comp 3 (Operator Crane K3): 5 distinct companies -> PASSES k-anonymity (>= 5)!
    [6, 3, "Surabaya", "2027-Q1", 8, "Shift malam gantry crane graving dock"],
    [13, 3, "Surabaya", "2027-Q1", 18, "Ekspansi dermaga peti kemas timur"],
    [8, 3, "Gresik", "2027-Q1", 6, "Operator crane pengangkatan blok baja"],
    [10, 3, "Batam", "2027-Q1", 10, "Heavy lift crane yard offshore"],
    [14, 3, "Batam", "2027-Q1", 15, "Shift tambahan terminal peti kemas Batu Ampar"],

    // Comp 5 (Teknisi Propulsi LNG): ONLY 3 companies -> PRIVACY LOCKED (< 5)!
    [6, 5, "Surabaya", "2027-Q2", 9, "Tender rahasia kapal dual-fuel LNG"],
    [10, 5, "Batam", "2027-Q2", 14, "Proyek konversi kapal LNG ekspor"],
    [11, 5, "Batam", "2027-Q2", 7, "Maintenans mesin propulsi khusus"],

    // Comp 6 (CNC Marine Milling): ONLY 2 companies -> PRIVACY LOCKED (< 5)!
    [7, 6, "Surabaya", "2027-Q2", 5, "Modernisasi bengkel CNC propeler"],
    [9, 6, "Gresik", "2027-Q2", 4, "CAD/CAM pemotongan plat lambung"],
  ];
  for (const d of demands) demStmt.run(...d);

  // 8. Vacancies (Verified NIB companies, some requiring K3/BKI Safety Gate)
  const vacStmt = db.prepare(
    `INSERT INTO vacancies (institution_id, title, type, city, required_competency_ids, require_k3_bki, shift_window, quota, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const vacs: Array<[number, string, string, string, string, number, string, number, string]> = [
    [6, "Magang Welder SMAW 3G Lambung Kapal", "MAGANG", "Surabaya", JSON.stringify([1, 7]), 1, "Shift Pagi Workshop (07.30–15.30)", 10, "OPEN"], // 1
    [13, "Magang Operator Crane & Keselamatan Dermaga", "MAGANG", "Surabaya", JSON.stringify([3, 8]), 1, "Non-Peak Window (13.00–17.00, Zero Disruption)", 8, "OPEN"], // 2
    [8, "Junior Pipe Fitter Konstruksi Baja", "KERJA", "Gresik", JSON.stringify([2, 1]), 1, "Reguler Galangan", 6, "OPEN"], // 3
    [10, "Welder Offshore SMAW 3G/4G (FTZ Batam)", "KERJA", "Batam", JSON.stringify([1, 7]), 1, "Shift Proyek Offshore", 15, "OPEN"], // 4
    [14, "Asisten Tally Kontainer & Operasional Yard", "MAGANG", "Batam", JSON.stringify([3, 8]), 0, "Non-Peak Terminal Window", 6, "OPEN"], // 5 (no mandatory K3)
    [7, "Teknisi Kelistrikan & Panel Kapal", "KERJA", "Surabaya", JSON.stringify([4]), 1, "Reguler Bengkel Listrik", 5, "OPEN"], // 6
  ];
  for (const v of vacs) vacStmt.run(...v);

  // 9. Applications (including COMPLETED internships ready for Super Tax Deduction export!)
  const appStmt = db.prepare(
    `INSERT INTO applications (vacancy_id, graduate_id, match_score, match_breakdown, k3_gate_passed, status, internship_hours, school_validated)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const apps: Array<[number, number, number, string, number, string, number, number]> = [
    [1, 6, 92, JSON.stringify({ skkni: 50, local: 7, k3: 20, city: 15 }), 1, "COMPLETED", 480, 1],
    [1, 11, 95, JSON.stringify({ skkni: 50, local: 10, k3: 20, city: 15 }), 1, "COMPLETED", 520, 1],
    [1, 7, 85, JSON.stringify({ skkni: 50, local: 15, k3: 20, city: 0 }), 1, "ACCEPTED", 240, 1],
    [2, 8, 85, JSON.stringify({ skkni: 50, local: 0, k3: 20, city: 15 }), 1, "COMPLETED", 360, 1],
    [3, 3, 100, JSON.stringify({ skkni: 50, local: 15, k3: 20, city: 15 }), 1, "COMPLETED", 480, 1],
    [4, 4, 100, JSON.stringify({ skkni: 50, local: 15, k3: 20, city: 15 }), 1, "ACCEPTED", 320, 1],
    [5, 9, 100, JSON.stringify({ skkni: 50, local: 15, k3: 20, city: 15 }), 1, "COMPLETED", 400, 1],
  ];
  for (const a of apps) appStmt.run(...a);

  // 10. Tracer Responses (Mix of VERIFIED_HRD, AUDITED_SCHOOL, and SELF_REPORTED awaiting 1-click HRD confirmation!)
  const trStmt = db.prepare(
    `INSERT INTO tracer_responses (graduate_id, period_months, work_status, is_field_matched, wait_time_months, employer_institution_id, employer_name_text, business_nib, verification_status, verified_by_user_id, verified_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const tracers: Array<[number, number, string, number, number, number | null, string, string, string, number | null, string | null]> = [
    [6, 6, "BEKERJA", 1, 2.5, 6, "PT Galangan Nusantara Surabaya", "", "VERIFIED_HRD", 3, "2026-11-10 10:00:00"],
    [7, 6, "BEKERJA", 1, 3.0, 8, "PT Dockyard Gresik Mandiri", "", "VERIFIED_HRD", 3, "2026-11-12 09:30:00"],
    [8, 6, "BEKERJA", 1, 2.0, 13, "PT Pelabuhan Nusantara Surabaya", "", "VERIFIED_HRD", 4, "2026-11-15 11:20:00"],
    [9, 6, "BEKERJA", 1, 3.5, 14, "PT Terminal Maritim Batam", "", "VERIFIED_HRD", 4, "2026-11-18 14:00:00"],
    [10, 6, "WIRAUSAHA", 1, 4.0, null, "Bengkel Las Maritim Mandiri Batam", "NIB-UMKM-21710098", "AUDITED_SCHOOL", 2, "2026-11-20 15:00:00"],
    // SELF_REPORTED awaiting 1-Click HRD verification (PT Galangan Nusantara & Pelabuhan!)
    [11, 6, "BEKERJA", 1, 2.5, 6, "PT Galangan Nusantara Surabaya", "", "SELF_REPORTED", null, null],
    [2, 3, "BEKERJA", 1, 3.0, 6, "PT Galangan Nusantara Surabaya", "", "SELF_REPORTED", null, null],
    [12, 6, "BELUM_BEKERJA", 0, 5.0, null, "", "", "SELF_REPORTED", null, null],
    [3, 3, "BEKERJA", 1, 3.5, 8, "PT Dockyard Gresik Mandiri", "", "SELF_REPORTED", null, null],
  ];
  for (const t of tracers) trStmt.run(...t);

  // 11. Initial Immutable Audit Logs
  logAudit(db, 7, "ADMIN", "VERIFY_INSTITUTION_NIB", "institutions", 6, {
    institution: "PT Galangan Nusantara Surabaya",
    nib: "NIB-8120102948101",
  });
  logAudit(db, 5, "LSP_BKI", "VERIFY_CERTIFICATION", "certifications", 3, {
    cert_number: "BKI-HULL-2026-0211",
    status: "VERIFIED",
  });
  logAudit(db, 3, "GALANGAN", "INPUT_PRIVATE_DEMAND", "demand_forecasts", 1, {
    quarter: "2027-Q1",
    privacy_mode: "TENANT_ISOLATED_K_ANONYMITY",
  });
  logAudit(db, 3, "GALANGAN", "VERIFY_TRACER_1CLICK", "tracer_responses", 1, {
    graduate_id: 6,
    verification_status: "VERIFIED_HRD",
  });

  return db;
}
