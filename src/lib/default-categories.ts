export type CategoryType = "INCOME" | "EXPENSE" | "BOTH";

export interface DefaultCategoryDef {
  name: string;
  slug: string;
  type: CategoryType;
  color: string;
  icon: string;
}

export const DEFAULT_CATEGORIES: DefaultCategoryDef[] = [
  // Income
  { name: "Salary", slug: "salary", type: "INCOME", color: "#10b981", icon: "briefcase" },
  { name: "Freelance", slug: "freelance", type: "INCOME", color: "#06b6d4", icon: "laptop" },
  { name: "Dividends", slug: "dividends", type: "INCOME", color: "#8b5cf6", icon: "trending-up" },
  { name: "Bonus", slug: "bonus", type: "INCOME", color: "#3b82f6", icon: "sparkles" },
  { name: "Other Income", slug: "other-income", type: "INCOME", color: "#14b8a6", icon: "plus-circle" },
  // Expenses
  { name: "Housing", slug: "housing", type: "EXPENSE", color: "#6366f1", icon: "home" },
  { name: "Food & Dining", slug: "food-dining", type: "EXPENSE", color: "#f59e0b", icon: "utensils" },
  { name: "Groceries", slug: "groceries", type: "EXPENSE", color: "#84cc16", icon: "shopping-cart" },
  { name: "Transportation", slug: "transportation", type: "EXPENSE", color: "#0ea5e9", icon: "car" },
  { name: "Utilities", slug: "utilities", type: "EXPENSE", color: "#f97316", icon: "zap" },
  { name: "Entertainment", slug: "entertainment", type: "EXPENSE", color: "#a855f7", icon: "film" },
  { name: "Subscriptions", slug: "subscriptions", type: "EXPENSE", color: "#ec4899", icon: "repeat" },
  { name: "Healthcare", slug: "healthcare", type: "EXPENSE", color: "#ef4444", icon: "heart-pulse" },
  { name: "Shopping", slug: "shopping", type: "EXPENSE", color: "#f43f5e", icon: "shopping-bag" },
  { name: "Travel", slug: "travel", type: "EXPENSE", color: "#06b6d4", icon: "plane" },
  { name: "Education", slug: "education", type: "EXPENSE", color: "#3b82f6", icon: "graduation-cap" },
  { name: "Debt Payment", slug: "debt-payment", type: "EXPENSE", color: "#fb7185", icon: "credit-card" },
  { name: "Investments", slug: "investments", type: "BOTH", color: "#8b5cf6", icon: "bar-chart-3" },
  { name: "Transfers", slug: "transfers", type: "BOTH", color: "#64748b", icon: "arrow-left-right" },
];

/**
 * Filters default categories matching a transaction direction (including BOTH).
 */
export function getCategoriesByType(type: "INCOME" | "EXPENSE"): DefaultCategoryDef[] {
  return DEFAULT_CATEGORIES.filter((cat) => cat.type === type || cat.type === "BOTH");
}

/**
 * Looks up a default category template by slug (case-insensitive).
 */
export function findCategoryTemplate(slug: string): DefaultCategoryDef | undefined {
  const normalized = slug.trim().toLowerCase();
  return DEFAULT_CATEGORIES.find((cat) => cat.slug === normalized);
}
