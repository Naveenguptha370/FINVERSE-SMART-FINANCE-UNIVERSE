// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "@/middleware";

describe("Next.js auth route protection middleware", () => {
  it("redirects unauthenticated requests on protected routes to /login with redirect query", () => {
    const req = new NextRequest("http://localhost:3000/dashboard");
    const res = middleware(req);

    expect(res.status).toBe(307);
    const location = res.headers.get("location");
    expect(location).toBe("http://localhost:3000/login?redirect=%2Fdashboard");

    const nestedReq = new NextRequest("http://localhost:3000/settings/security");
    const nestedRes = middleware(nestedReq);
    expect(nestedRes.headers.get("location")).toBe(
      "http://localhost:3000/login?redirect=%2Fsettings%2Fsecurity"
    );
  });

  it("allows protected routes when finverse_session cookie is present", () => {
    const req = new NextRequest("http://localhost:3000/transactions", {
      headers: { cookie: "finverse_session=signed.jwt.token" },
    });
    const res = middleware(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("passes through public routes without requiring a session cookie", () => {
    const loginRes = middleware(new NextRequest("http://localhost:3000/login"));
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers.get("location")).toBeNull();

    const homeRes = middleware(new NextRequest("http://localhost:3000/"));
    expect(homeRes.status).toBe(200);
    expect(homeRes.headers.get("location")).toBeNull();
  });
});
