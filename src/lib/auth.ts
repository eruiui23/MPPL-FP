import { cookies } from "next/headers";
import { ensureSeeded } from "./seed";

export type UserRole =
  | "LULUSAN"
  | "SEKOLAH"
  | "GALANGAN"
  | "PELABUHAN"
  | "LSP_BKI"
  | "DISNAKER"
  | "ADMIN";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  institution_id: number;
  institution_name: string;
  institution_type: string;
  institution_verified: number;
  city: string;
  graduate_id: number | null;
}

export const SESSION_COOKIE = "mt_demo_user_id";

export async function getSessionUser(explicitUserId?: number): Promise<SessionUser> {
  const db = ensureSeeded();
  let uid = explicitUserId;
  if (!uid) {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE)?.value;
    uid = raw ? Number(raw) : 6; // Default to Disnaker or Demo Role #1
    if (!uid || Number.isNaN(uid)) uid = 6;
  }

  let row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.institution_id, u.city,
              i.name as institution_name, i.type as institution_type, i.is_verified as institution_verified,
              gp.id as graduate_id
       FROM users u
       JOIN institutions i ON i.id = u.institution_id
       LEFT JOIN graduate_profiles gp ON gp.user_id = u.id
       WHERE u.id = ?`
    )
    .get(uid) as unknown as SessionUser | undefined;

  if (!row) {
    row = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role, u.institution_id, u.city,
                i.name as institution_name, i.type as institution_type, i.is_verified as institution_verified,
                gp.id as graduate_id
         FROM users u
         JOIN institutions i ON i.id = u.institution_id
         LEFT JOIN graduate_profiles gp ON gp.user_id = u.id
         WHERE u.is_demo_account = 1
         ORDER BY u.id ASC LIMIT 1`
      )
      .get() as unknown as SessionUser;
  }
  return row;
}

export function getDemoAccounts(): SessionUser[] {
  const db = ensureSeeded();
  return db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.institution_id, u.city,
              i.name as institution_name, i.type as institution_type, i.is_verified as institution_verified,
              gp.id as graduate_id
       FROM users u
       JOIN institutions i ON i.id = u.institution_id
       LEFT JOIN graduate_profiles gp ON gp.user_id = u.id
       WHERE u.is_demo_account = 1
       ORDER BY u.id ASC`
    )
    .all() as unknown as SessionUser[];
}
