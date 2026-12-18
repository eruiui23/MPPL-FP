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

export const SESSION_COOKIE = "mt_session_uid";

const USER_SELECT_SQL = `
  SELECT u.id, u.name, u.email, u.role, u.institution_id, u.city,
         i.name as institution_name, i.type as institution_type, i.is_verified as institution_verified,
         gp.id as graduate_id
  FROM users u
  JOIN institutions i ON i.id = u.institution_id
  LEFT JOIN graduate_profiles gp ON gp.user_id = u.id
`;

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const uid = Number(raw);
  if (!uid || Number.isNaN(uid)) return null;

  const db = ensureSeeded();
  const row = db
    .prepare(`${USER_SELECT_SQL} WHERE u.id = ?`)
    .get(uid) as unknown as SessionUser | undefined;

  return row ?? null;
}

export function authenticateUser(email: string, password: string): SessionUser | null {
  const db = ensureSeeded();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) return null;

  const row = db
    .prepare(`${USER_SELECT_SQL} WHERE LOWER(u.email) = ? AND u.password_hash = ?`)
    .get(cleanEmail, password) as unknown as SessionUser | undefined;

  return row ?? null;
}
