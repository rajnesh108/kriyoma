import { NextResponse } from "next/server";
import { adminCookieName, adminSessionValue, credentialsMatch } from "../../../lib/auth";

export async function POST(request: Request): Promise<NextResponse> {
  const form = await request.formData();
  const loginName = String(form.get("login") ?? "");
  const password = String(form.get("password") ?? "");
  const origin = new URL(request.url).origin;
  if (!credentialsMatch(loginName, password)) {
    return NextResponse.redirect(new URL("/admin?error=1", origin), 303);
  }
  const response = NextResponse.redirect(new URL("/admin/dashboard", origin), 303);
  response.cookies.set(adminCookieName, adminSessionValue(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
