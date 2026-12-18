import { describe, expect, it } from "vitest";
import { buildSafeCsv, sanitizeExportFilename } from "@/lib/csv-export";

describe("FINVERSE formula-safe CSV export", () => {
  it("builds CRLF CSV documents and escapes spreadsheet formulas", () => {
    const csv = buildSafeCsv(
      ["Date", "Description", "Amount"],
      [
        ["2026-01-01", "=HYPERLINK(\"http://evil\")", 42.5],
        ["2026-01-02", "Coffee \"Roast\"", -5.25],
      ]
    );
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('"Date","Description","Amount"');
    expect(lines[1]).toContain('"\'=HYPERLINK(""http://evil"")"');
    expect(lines[2]).toContain('"Coffee ""Roast"""');
  });

  it("sanitizes export filenames safely", () => {
    expect(sanitizeExportFilename("My Monthly Report! 2026")).toBe("my-monthly-report-2026.csv");
    expect(sanitizeExportFilename("!!!")).toBe("finverse-export.csv");
  });
});
