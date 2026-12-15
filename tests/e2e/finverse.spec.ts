import { test, expect } from "@playwright/test";

test.describe("FINVERSE public and auth flows", () => {
  test("landing page renders hero and navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Navigate Your Entire")).toBeVisible();
    await expect(page.getByRole("link", { name: /Get Started/i })).toBeVisible();
  });

  test("unauthenticated access to /dashboard redirects to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("login page displays demo credentials helper", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("demo@finverse.app")).toBeVisible();
  });
});
