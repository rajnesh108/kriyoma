import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const adminCookieName = "kriyoma_admin";

function safeEqual(left: string, right: string): boolean {
  const actual = Buffer.from(left);
  const expected = Buffer.from(right);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function credentialsMatch(login: string, password: string): boolean {
  const expectedLogin = process.env.ADMIN_LOGIN ?? "admin";
  const expectedPassword = process.env.ADMIN_PASSWORD ?? "kriyoma";
  return safeEqual(login, expectedLogin) && safeEqual(password, expectedPassword);
}

export function adminSessionValue(): string {
  const secret = process.env.ADMIN_SESSION_SECRET ?? "kriyoma-local-session";
  return createHmac("sha256", secret).update("kriyoma-admin").digest("hex");
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  const value = jar.get(adminCookieName)?.value;
  if (!value) return false;
  return safeEqual(value, adminSessionValue());
}
