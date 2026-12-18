export type NotificationKind =
  | "BUDGET_ALERT"
  | "BILL_REMINDER"
  | "GOAL_MILESTONE"
  | "SECURITY"
  | "SYSTEM";

export interface NotificationItemInput {
  id: string;
  type: NotificationKind;
  isRead: boolean;
  createdAt: Date | string;
}

const NOTIFICATION_LABELS: Record<NotificationKind, string> = {
  BUDGET_ALERT: "Budget Alert",
  BILL_REMINDER: "Bill Reminder",
  GOAL_MILESTONE: "Goal Milestone",
  SECURITY: "Security",
  SYSTEM: "System",
};

/**
 * Counts unread notifications across a list.
 */
export function countUnreadNotifications(items: { isRead: boolean }[]): number {
  return items.reduce((count, item) => (item.isRead ? count : count + 1), 0);
}

/**
 * Returns human-readable display label for a notification category.
 */
export function getNotificationCategoryLabel(type: NotificationKind): string {
  return NOTIFICATION_LABELS[type];
}

/**
 * Filters notifications by category and optional unread-only toggle.
 */
export function filterNotifications<T extends NotificationItemInput>(
  items: T[],
  options?: { type?: NotificationKind | "ALL"; unreadOnly?: boolean }
): T[] {
  return items.filter((item) => {
    if (options?.unreadOnly && item.isRead) return false;
    if (options?.type && options.type !== "ALL" && item.type !== options.type) return false;
    return true;
  });
}
