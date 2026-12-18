import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/accounts",
  "/transactions",
  "/budgets",
  "/goals",
  "/investments",
  "/debts",
  "/analytics",
  "/reports",
  "/insights",
  "/notifications",
  "/settings",
  "/onboarding",
];

const SESSION_COOKIE_NAME = "finverse_session";

/**
 * Checks whether a URL pathname requires an authenticated session cookie.
 */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/accounts/:path*",
    "/transactions/:path*",
    "/budgets/:path*",
    "/goals/:path*",
    "/investments/:path*",
    "/debts/:path*",
    "/analytics/:path*",
    "/reports/:path*",
    "/insights/:path*",
    "/notifications/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
  ],
};
