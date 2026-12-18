import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { isProtectedPath, middleware } from "@/middleware";

describe("FINVERSE route protection middleware", () => {
  it("distinguishes protected app routes from public auth routes", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/settings/security")).toBe(true);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isProtectedPath("/register")).toBe(false);
    expect(isProtectedPath("/")).toBe(false);
  });

  it("redirects unauthenticated protected requests to /login with redirect param", () => {
    const req = new NextRequest("https://finverse.local/budgets");
    const res = middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://finverse.local/login?redirect=%2Fbudgets");
  });

  it("allows protected requests that carry a session cookie", () => {
    const req = new NextRequest("https://finverse.local/budgets", {
      headers: { cookie: "finverse_session=signed.jwt.token" },
    });
    const res = middleware(req);
    expect(res.status).toBe(200);
  });
});
