import { NextResponse } from "next/server";
import { adminCookieName } from "../../../lib/auth";

export async function POST(request: Request): Promise<NextResponse> {
  const origin = new URL(request.url).origin;
  const response = NextResponse.redirect(new URL("/admin", origin), 303);
  response.cookies.set(adminCookieName, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
