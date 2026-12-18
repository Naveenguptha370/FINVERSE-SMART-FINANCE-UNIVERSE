import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatShortDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function getMonthName(month: number): string {
  return new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(2026, month - 1, 1));
}

/**
 * Returns inclusive start and end Date boundaries for the given 1-based month and year.
 */
export function getMonthDateRange(month: number, year: number): { start: Date; end: Date } {
  const safeMonth = Math.min(12, Math.max(1, Math.trunc(month)));
  const start = new Date(year, safeMonth - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, safeMonth, 0, 23, 59, 59, 999);
  return { start, end };
}

/**
 * Returns the previous calendar month and year (wrapping January -> December of prior year).
 */
export function getPreviousMonth(month: number, year: number): { month: number; year: number } {
  if (month <= 1) {
    return { month: 12, year: year - 1 };
  }
  return { month: month - 1, year };
}

/**
 * Truncates text cleanly to maxLength, appending an ellipsis when shortened.
 */
export function truncateText(text: string, maxLength: number): string {
  if (maxLength <= 0) return "";
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  if (maxLength <= 3) return trimmed.slice(0, maxLength);
  return `${trimmed.slice(0, maxLength - 3).trimEnd()}...`;
}

/**
 * Parses a numeric value safely, returning the fallback when NaN or non-finite.
 */
export function safeParseNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}
