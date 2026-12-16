import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";

describe("CSV parsing", () => {
  it("parses quoted fields and escaped quotes", () => {
    expect(parseCsv('name,notes\n"Coffee ""Shop""","Breakfast, with ""friends"""')).toEqual([
      ["name", "notes"],
      ["Coffee \"Shop\"", "Breakfast, with \"friends\""],
    ]);
  });

  it("supports BOM and CRLF line endings", () => {
    expect(parseCsv("\uFEFFaccount,type\r\nchecking,EXPENSE\r\n")).toEqual([
      ["account", "type"],
      ["checking", "EXPENSE"],
    ]);
  });

  it("rejects an unclosed quoted field", () => {
    expect(() => parseCsv('name,notes\n"Coffee,breakfast')).toThrow("unclosed");
  });

  it("rejects characters after a closing quoted field", () => {
    expect(() => parseCsv('name,notes\n"Coffee"x,breakfast')).toThrow("after a closing CSV quote");
  });
});
