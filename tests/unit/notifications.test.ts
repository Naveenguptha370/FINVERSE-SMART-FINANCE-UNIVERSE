import { describe, expect, it } from "vitest";
import {
  countUnreadNotifications,
  filterNotifications,
  getNotificationCategoryLabel,
  type NotificationItemInput,
} from "@/lib/notifications";

const sampleNotifications: NotificationItemInput[] = [
  { id: "n1", type: "BUDGET_ALERT", isRead: false, createdAt: "2026-06-01T10:00:00Z" },
  { id: "n2", type: "GOAL_MILESTONE", isRead: true, createdAt: "2026-06-02T10:00:00Z" },
  { id: "n3", type: "SECURITY", isRead: false, createdAt: "2026-06-03T10:00:00Z" },
];

describe("FINVERSE notification helpers", () => {
  it("counts unread notifications and formats category labels", () => {
    expect(countUnreadNotifications(sampleNotifications)).toBe(2);
    expect(getNotificationCategoryLabel("BUDGET_ALERT")).toBe("Budget Alert");
    expect(getNotificationCategoryLabel("GOAL_MILESTONE")).toBe("Goal Milestone");
  });

  it("filters notifications by category and unreadOnly flag", () => {
    expect(filterNotifications(sampleNotifications, { unreadOnly: true })).toHaveLength(2);
    expect(filterNotifications(sampleNotifications, { type: "SECURITY" })).toHaveLength(1);
    expect(
      filterNotifications(sampleNotifications, { type: "GOAL_MILESTONE", unreadOnly: true })
    ).toHaveLength(0);
  });
});
