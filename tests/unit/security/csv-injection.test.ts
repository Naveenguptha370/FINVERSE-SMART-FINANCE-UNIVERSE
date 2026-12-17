import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "@/lib/money";

describe("CSV CWE-1236 formula injection escaping matrix", () => {
  it("escapes all dangerous spreadsheet formula prefixes", () => {
    expect(escapeCsvCell("=1+1")).toBe('"\'=1+1"');
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe('"\'+SUM(A1:A2)"');
    expect(escapeCsvCell("-2+3")).toBe('"\'-2+3"');
    expect(escapeCsvCell("@HYPERLINK()")).toBe('"\'@HYPERLINK()"');
    expect(escapeCsvCell("\t=CMD")).toBe('"\'\t=CMD"');
    expect(escapeCsvCell("\r=CMD")).toBe('"\'\r=CMD"');
  });

  it("safely quotes commas, embedded quotes, primitives, and nullish values", () => {
    expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""');
    expect(escapeCsvCell(123.45)).toBe('"123.45"');
    expect(escapeCsvCell(false)).toBe('"false"');
    expect(escapeCsvCell(undefined)).toBe('""');
    expect(escapeCsvCell(null)).toBe('""');
  });
});
