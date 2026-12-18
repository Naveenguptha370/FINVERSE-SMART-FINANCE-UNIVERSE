import { describe, expect, it } from "vitest";
import { parsePaginationParams, parseSortParams } from "@/lib/query-params";

describe("FINVERSE API query parameter parsers", () => {
  it("parses and clamps pagination parameters safely", () => {
    expect(parsePaginationParams(new URLSearchParams("page=3&limit=20"))).toEqual({
      page: 3,
      limit: 20,
      skip: 40,
    });
    expect(parsePaginationParams(new URLSearchParams("page=-2&limit=500"))).toEqual({
      page: 1,
      limit: 100,
      skip: 0,
    });
    expect(parsePaginationParams(new URLSearchParams("page=abc"))).toEqual({
      page: 1,
      limit: 25,
      skip: 0,
    });
  });

  it("enforces whitelisted sort fields and order direction", () => {
    const allowed = ["date", "amount", "description"] as const;
    expect(
      parseSortParams(new URLSearchParams("sortBy=amount&order=asc"), allowed, "date")
    ).toEqual({ sortBy: "amount", order: "asc" });

    expect(
      parseSortParams(new URLSearchParams("sortBy=sqlInjection&order=bad"), allowed, "date")
    ).toEqual({ sortBy: "date", order: "desc" });
  });
});
