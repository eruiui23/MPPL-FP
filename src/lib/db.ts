import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.join(process.cwd(), "data");
export const DB_PATH = path.join(DATA_DIR, "maritimterampil.db");

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec("PRAGMA foreign_keys = ON;");
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    initSchema(dbInstance);
  }
  return dbInstance;
}

export function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS institutions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('SMK','KAMPUS','GALANGAN','PELABUHAN','LSP_BKI','DISNAKER','KONSORSIUM')),
      city TEXT NOT NULL CHECK(city IN ('Surabaya','Gresik','Batam')),
      registration_number TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('LULUSAN','SEKOLAH','GALANGAN','PELABUHAN','LSP_BKI','DISNAKER','ADMIN')),
      institution_id INTEGER NOT NULL REFERENCES institutions(id),
      city TEXT NOT NULL CHECK(city IN ('Surabaya','Gresik','Batam')),
      is_demo_account INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS competency_standards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      is_local_tag INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS graduate_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
      institution_id INTEGER NOT NULL REFERENCES institutions(id),
      nim_nisn TEXT NOT NULL UNIQUE,
      major TEXT NOT NULL,
      graduation_year INTEGER NOT NULL,
      phone_wa TEXT NOT NULL,
      city TEXT NOT NULL CHECK(city IN ('Surabaya','Gresik','Batam')),
      consent_visible INTEGER NOT NULL DEFAULT 1,
      tracer_token TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS graduate_competencies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      graduate_id INTEGER NOT NULL REFERENCES graduate_profiles(id) ON DELETE CASCADE,
      competency_id INTEGER NOT NULL REFERENCES competency_standards(id),
      proficiency_level TEXT NOT NULL CHECK(proficiency_level IN ('DASAR','MENENGAH','MAHIR')),
      UNIQUE(graduate_id, competency_id)
    );

    CREATE TABLE IF NOT EXISTS certifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      graduate_id INTEGER NOT NULL REFERENCES graduate_profiles(id) ON DELETE CASCADE,
      issuer_institution_id INTEGER NOT NULL REFERENCES institutions(id),
      cert_type TEXT NOT NULL CHECK(cert_type IN ('BNSP','BKI','K3_MARITIM','BST')),
      cert_number TEXT NOT NULL,
      issued_date TEXT NOT NULL,
      valid_until TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('PENDING','VERIFIED','EXPIRED','REJECTED')),
      verified_by_user_id INTEGER REFERENCES users(id),
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS demand_forecasts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      institution_id INTEGER NOT NULL REFERENCES institutions(id),
      competency_id INTEGER NOT NULL REFERENCES competency_standards(id),
      city TEXT NOT NULL CHECK(city IN ('Surabaya','Gresik','Batam')),
      quarter TEXT NOT NULL,
      headcount_needed INTEGER NOT NULL,
      notes_private TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vacancies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      institution_id INTEGER NOT NULL REFERENCES institutions(id),
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('MAGANG','KERJA')),
      city TEXT NOT NULL CHECK(city IN ('Surabaya','Gresik','Batam')),
      required_competency_ids TEXT NOT NULL,
      require_k3_bki INTEGER NOT NULL DEFAULT 1,
      shift_window TEXT NOT NULL DEFAULT 'Non-Peak Shift (Zero Disruption)',
      quota INTEGER NOT NULL DEFAULT 5,
      status TEXT NOT NULL CHECK(status IN ('OPEN','CLOSED')) DEFAULT 'OPEN',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vacancy_id INTEGER NOT NULL REFERENCES vacancies(id),
      graduate_id INTEGER NOT NULL REFERENCES graduate_profiles(id),
      match_score INTEGER NOT NULL,
      match_breakdown TEXT NOT NULL,
      k3_gate_passed INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('APPLIED','SHORTLISTED','ACCEPTED','COMPLETED','REJECTED')) DEFAULT 'APPLIED',
      internship_hours INTEGER NOT NULL DEFAULT 0,
      school_validated INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(vacancy_id, graduate_id)
    );

    CREATE TABLE IF NOT EXISTS tracer_responses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      graduate_id INTEGER NOT NULL REFERENCES graduate_profiles(id),
      period_months INTEGER NOT NULL CHECK(period_months IN (3,6,12,24)),
      work_status TEXT NOT NULL CHECK(work_status IN ('BEKERJA','WIRAUSAHA','BELUM_BEKERJA')),
      is_field_matched INTEGER NOT NULL DEFAULT 0,
      wait_time_months REAL NOT NULL DEFAULT 0,
      employer_institution_id INTEGER REFERENCES institutions(id),
      employer_name_text TEXT NOT NULL DEFAULT '',
      business_nib TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL CHECK(verification_status IN ('SELF_REPORTED','VERIFIED_HRD','AUDITED_SCHOOL')) DEFAULT 'SELF_REPORTED',
      verified_by_user_id INTEGER REFERENCES users(id),
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER REFERENCES users(id),
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_table TEXT NOT NULL,
      target_id TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function logAudit(
  db: DatabaseSync,
  actorUserId: number | null,
  actorRole: string,
  action: string,
  targetTable: string,
  targetId: string | number,
  metadata: Record<string, unknown> = {}
) {
  db.prepare(
    `INSERT INTO audit_logs (actor_user_id, actor_role, action, target_table, target_id, metadata_json)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(actorUserId, actorRole, action, targetTable, String(targetId), JSON.stringify(metadata));
}
