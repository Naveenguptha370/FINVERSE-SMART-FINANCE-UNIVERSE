import { escapeCsvCell } from "@/lib/money";

/**
 * Builds a CRLF-delimited CSV string with spreadsheet formula-injection protection (CWE-1236).
 */
export function buildSafeCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headerLine, ...bodyLines].join("\r\n");
}

/**
 * Sanitizes a download filename stem for Content-Disposition headers.
 */
export function sanitizeExportFilename(name: string, ext = "csv"): string {
  const stem = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${stem || "finverse-export"}.${ext}`;
}
