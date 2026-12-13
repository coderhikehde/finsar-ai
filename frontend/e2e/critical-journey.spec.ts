import { expect, test } from "@playwright/test";
import { mockApi } from "./mock-api";

test.describe("critical compliance journey", () => {
  test("login → alert → investigation → narrative → submit SAR for approval", async ({ page }) => {
    const { unmocked } = await mockApi(page);

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in to the compliance console" })).toBeVisible();

    await page.getByRole("button", { name: /Compliance Officer/ }).click();
    await expect(page.locator("#username")).toHaveValue("compliance");
    await page.getByRole("button", { name: "Sign in securely" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: "Compliance dashboard" })).toBeVisible();

    // Open an alert from the triage queue.
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /Alerts/ }).click();
    await expect(page).toHaveURL(/\/alerts/);
    await expect(page.getByRole("heading", { name: "Alerts", exact: true })).toBeVisible();
    await page.getByRole("row", { name: /Aarav Sharma/ }).click();
    await expect(page).toHaveURL(/\/accounts\/10294/);
    await expect(page.getByRole("heading", { name: "Aarav Sharma" })).toBeVisible();

    // Run the investigation and land on the generated case.
    await page.getByRole("button", { name: "Run investigation", exact: true }).click();
    const runDialog = page.getByRole("dialog");
    await expect(runDialog).toBeVisible();
    await runDialog.getByRole("button", { name: "Run investigation", exact: true }).click();
    await expect(page).toHaveURL(/\/cases\/CASE-2026-501/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "Aarav Sharma" })).toBeVisible();

    // Review the narrative and its cited evidence.
    await page.getByRole("tab", { name: "Narrative" }).click();
    await expect(page.getByText("SAR narrative")).toBeVisible();
    await expect(page.getByText(/Inflow was 49\.50x/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cited evidence" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Regulatory citations" })).toBeVisible();

    // Submit the SAR for approval from the report page.
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /Reports/ }).click();
    await expect(page).toHaveURL(/\/reports/);
    await page.getByRole("link", { name: "Review", exact: true }).first().click();
    await expect(page).toHaveURL(/\/reports\/501/);
    await expect(page.getByRole("heading", { name: "Approval panel" })).toBeVisible();

    await page.getByRole("button", { name: "Submit for review", exact: true }).click();
    const submitDialog = page.getByRole("dialog");
    await submitDialog.getByRole("button", { name: /Confirm submit/i }).click();

    await expect(page.locator('[aria-current="step"]')).toHaveText(/Under review/);
    await expect(page.getByText(/Maker-checker: you authored this SAR/)).toBeVisible();

    expect(unmocked, `Unmocked API calls: ${unmocked.join(", ")}`).toEqual([]);
  });
});
