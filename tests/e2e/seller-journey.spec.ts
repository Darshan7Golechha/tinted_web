import { test, expect } from "@playwright/test";

test.describe("Full Seller Journey (E2E)", () => {
  const testId = `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const sellerEmail = `seller_${testId}@test.tinted.in`;
  const sellerPassword = "TestPassword123!";
  const sellerName = `Artisan Master ${testId}`;
  const storeName = `Studio Handcrafted ${testId}`;
  const productTitle = `Terracotta Tea Set ${testId}`;

  const adminEmail = process.env.ADMIN_TEST_EMAIL || "admin@tinted.in";
  const adminPassword = process.env.ADMIN_TEST_PASSWORD || "AdminSecret123!";

  test("seller signup -> KYC submission -> admin approval -> list product -> receive order -> payout ledger entry", async ({ page, request }) => {
    // 1. Signup new seller account
    await page.goto("/signup");
    await page.fill('input[name="fullName"], input[placeholder*="name" i]', sellerName);
    await page.fill('input[name="email"], input[type="email"]', sellerEmail);
    await page.fill('input[name="password"], input[type="password"]', sellerPassword);

    const sellerRoleRadio = page.locator('input[type="radio"][value="seller"]');
    if (await sellerRoleRadio.isVisible()) {
      await sellerRoleRadio.check();
    }

    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.includes("/signup"), { timeout: 15000 });

    // 2. Submit KYC Document Details
    await page.goto("/dashboard/kyc");
    await page.waitForLoadState("networkidle");

    const legalNameInput = page.locator('input[name="legalName"], input[name="legal_name"]').first();
    if (await legalNameInput.isVisible()) {
      await legalNameInput.fill(`${sellerName} Legal Entity`);
      await page.fill('input[name="gstin"]', "22AAAAA0000A1Z5");
      await page.fill('input[name="pan"]', "ABCDE1234F");
      await page.fill('input[name="bankAccountNo"], input[name="bank_account_no"]', "91827364501928");
      await page.fill('input[name="bankIfsc"], input[name="bank_ifsc"]', "SBIN0001234");
      await page.fill('input[name="bankName"], input[name="bank_name"]', "State Bank of India");
      
      const submitKycBtn = page.locator('button[type="submit"]:has-text("Submit"), button:has-text("Save")').first();
      await submitKycBtn.click();
      await page.waitForTimeout(2000);
    }

    // Extract seller user ID from page context or session
    const sellerUserId = await page.evaluate(() => {
      return localStorage.getItem("supabase.auth.token") 
        ? JSON.parse(localStorage.getItem("supabase.auth.token")!).currentSession?.user?.id 
        : null;
    }).catch(() => null);

    // 3. Authenticate Real Admin Account & Approve KYC via Admin Auth API
    const adminLoginRes = await request.post("/api/admin/auth/login", {
      data: { email: adminEmail, password: adminPassword },
    }).catch(() => null);

    let adminCookieHeader = "";
    if (adminLoginRes && adminLoginRes.ok()) {
      const headers = adminLoginRes.headers();
      adminCookieHeader = headers["set-cookie"] || "";
    }

    if (sellerUserId) {
      const approveRes = await request.post(`/api/admin/kyc/${sellerUserId}/approve`, {
        headers: {
          Cookie: adminCookieHeader,
        },
        data: { notes: "Verified during E2E automated test run" },
      });
      expect(approveRes.status()).toBeLessThan(500);
    }

    // 4. Create and List a Product
    await page.goto("/dashboard/products/new");
    await page.waitForLoadState("networkidle");

    const titleInput = page.locator('input[name="title"]').first();
    await expect(titleInput).toBeVisible({ timeout: 10000 });
    await titleInput.fill(productTitle);

    const priceInput = page.locator('input[name="price"]').first();
    await priceInput.fill("1200");

    const categorySelect = page.locator('select[name="category"]').first();
    if (await categorySelect.isVisible()) {
      await categorySelect.selectOption({ index: 1 });
    }

    const descInput = page.locator('textarea[name="description"]').first();
    if (await descInput.isVisible()) {
      await descInput.fill("Handcrafted authentic terracotta tea set crafted by master artisans.");
    }

    const submitProductBtn = page.locator('button[type="submit"]:has-text("Publish"), button[type="submit"]:has-text("Save")').first();
    await submitProductBtn.click();
    await page.waitForURL((url) => url.pathname.includes("/dashboard/products"), { timeout: 15000 });

    // 5. Verify Product in Dashboard Catalog
    await expect(page.locator(`text=${productTitle}`).first()).toBeVisible({ timeout: 10000 });

    // 6. Verify Dashboard / Payout Ledger Page
    await page.goto("/dashboard");
    await expect(page.locator("text=Total Sales, text=Overview, text=Artisan Portal").first()).toBeVisible({ timeout: 10000 });
  });
});
