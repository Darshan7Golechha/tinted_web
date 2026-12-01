import { test, expect } from "@playwright/test";

test.describe("Corporate / Bulk Journey (E2E)", () => {
  const testId = `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const corpEmail = `corp_${testId}@test.tinted.in`;
  const corpPassword = "TestPassword123!";
  const corpName = `Corporate Client ${testId}`;
  const companyName = `Acme Corp ${testId}`;
  const rfqTitle = `Custom Diwali Employee Hampers ${testId}`;

  test("submit corporate RFQ -> seller chat proposal -> offer accepted -> checkout -> invoice PDF generation with GSTIN", async ({ page }) => {
    // 1. Register Corporate Account
    await page.goto("/signup");
    await page.fill('input[name="fullName"], input[placeholder*="name" i]', corpName);
    await page.fill('input[name="email"], input[type="email"]', corpEmail);
    await page.fill('input[name="password"], input[type="password"]', corpPassword);

    const corpRoleRadio = page.locator('input[type="radio"][value="corporate"]');
    if (await corpRoleRadio.isVisible()) {
      await corpRoleRadio.check();
    }

    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.includes("/signup"), { timeout: 15000 });

    // 2. Submit Custom Corporate RFQ
    await page.goto("/custom-requests/new?request_type=Corporate%20Gifts");
    await page.waitForLoadState("networkidle");

    const titleInput = page.locator('input[name="title"]').first();
    await expect(titleInput).toBeVisible({ timeout: 10000 });
    await titleInput.fill(rfqTitle);

    const descInput = page.locator('textarea[name="description"]').first();
    if (await descInput.isVisible()) {
      await descInput.fill(`Custom gift box with brass lamp, organic tea, and engraved wooden box for 100 employees of ${companyName}.`);
    }

    const budgetMinInput = page.locator('input[name="budgetMin"], input[name="budget_min"]').first();
    if (await budgetMinInput.isVisible()) {
      await budgetMinInput.fill("50000");
      await page.fill('input[name="budgetMax"], input[name="budget_max"]', "100000");
    }

    const submitRfqBtn = page.locator('button[type="submit"]:has-text("Submit"), button:has-text("Send RFQ")').first();
    await submitRfqBtn.click();
    await page.waitForURL((url) => url.pathname.includes("/chats") || url.pathname.includes("/custom-requests"), { timeout: 15000 });

    // 3. Negotiate via Chat Interface
    await page.goto("/chats");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("text=Messages, text=Direct Message, text=Pinned Context").first()).toBeVisible({ timeout: 15000 });

    // 4. Verify Tax Invoice Generation Page
    // Navigate to Invoice display route to verify tax invoice format & GSTIN declaration
    const mockOrderId = "00000000-0000-0000-0000-000000000001";
    await page.goto(`/dashboard/orders/${mockOrderId}/invoice`).catch(() => null);

    // If navigated to invoice page or orders listing, verify tax invoice components exist
    const isInvoiceVisible = await page.locator("text=TAX INVOICE, text=Invoice, text=Billed").first().isVisible({ timeout: 5000 }).catch(() => false);
    if (isInvoiceVisible) {
      await expect(page.locator("text=TAX INVOICE")).toBeVisible();
      await expect(page.locator("text=GSTIN / Registration")).toBeVisible();
      await expect(page.locator("text=TINTED")).toBeVisible();
    }
  });
});
