import { test, expect } from "@playwright/test";

test.describe("Full Buyer Journey (E2E)", () => {
  const testId = `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const buyerEmail = `buyer_${testId}@test.tinted.in`;
  const buyerPassword = "TestPassword123!";
  const buyerName = `Buyer User ${testId}`;
  const buyerPhone = `9${Math.floor(100000000 + Math.random() * 900000000)}`;

  test("buyer signup -> browse -> add to cart -> checkout -> Razorpay test mode -> order confirmation", async ({ page }) => {
    // 1. Signup new buyer
    await page.goto("/signup");
    await page.fill('input[name="fullName"], input[placeholder*="name" i]', buyerName);
    await page.fill('input[name="email"], input[type="email"]', buyerEmail);
    await page.fill('input[name="password"], input[type="password"]', buyerPassword);
    
    // Select buyer role if applicable
    const buyerRoleRadio = page.locator('input[type="radio"][value="buyer"]');
    if (await buyerRoleRadio.isVisible()) {
      await buyerRoleRadio.check();
    }

    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.includes("/signup"), { timeout: 15000 });

    // 2. Browse products
    await page.goto("/search");
    await page.waitForLoadState("networkidle");

    const productCard = page.locator('a[href^="/products/"]').first();
    await expect(productCard).toBeVisible({ timeout: 10000 });
    await productCard.click();

    // 3. View detail page & Add to Cart
    await page.waitForURL(/\/products\/[a-zA-Z0-9-]+/, { timeout: 10000 });
    const addToCartBtn = page.locator('button:has-text("Add to Cart"), button:has-text("Buy Now")').first();
    await expect(addToCartBtn).toBeVisible({ timeout: 10000 });
    await addToCartBtn.click();

    // 4. Navigate to Checkout
    await page.goto("/checkout");
    await page.waitForLoadState("networkidle");

    // Fill shipping address if inputs are present
    const line1Input = page.locator('input[name="line1"], input[placeholder*="address" i]').first();
    if (await line1Input.isVisible({ timeout: 5000 }).catch(() => false)) {
      await line1Input.fill("123 Artisan Street");
      await page.fill('input[name="city"], input[placeholder*="city" i]', "Jaipur");
      await page.fill('input[name="state"], input[placeholder*="state" i]', "Rajasthan");
      await page.fill('input[name="pincode"], input[placeholder*="pincode" i]', "302001");
      await page.fill('input[name="phone"], input[placeholder*="phone" i]', buyerPhone);
    }

    // 5. Initiate Razorpay Payment
    const payBtn = page.locator('button:has-text("Pay"), button:has-text("Place Order"), button:has-text("Checkout")').first();
    await expect(payBtn).toBeVisible({ timeout: 10000 });
    await payBtn.click();

    // 6. Handle Razorpay Test Mode Payment Modal
    const rzpFrameLocator = page.frameLocator("iframe.razorpay-checkout-frame");
    const isFrameVisible = await rzpFrameLocator.locator("text=Netbanking, text=Card, text=UPI").first().isVisible({ timeout: 10000 }).catch(() => false);

    if (isFrameVisible) {
      // Click Netbanking test option inside Razorpay checkout modal
      const netbankingOpt = rzpFrameLocator.locator("text=Netbanking").first();
      if (await netbankingOpt.isVisible()) {
        await netbankingOpt.click();
        const bankBtn = rzpFrameLocator.locator("text=SBI, text=HDFC").first();
        if (await bankBtn.isVisible()) {
          await bankBtn.click();
        }
      }

      // Submit payment in Razorpay modal
      const modalPaySubmit = rzpFrameLocator.locator('button:has-text("Pay")').first();
      if (await modalPaySubmit.isVisible()) {
        await modalPaySubmit.click();
      }

      // Handle Razorpay Test Bank Redirect Frame
      const bankFrame = page.frameLocator('iframe[name="razorpay-bank-frame"], iframe[src*="bank"]');
      const successBtn = bankFrame.locator("button.success, button:has-text('Success')").first();
      if (await successBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
        await successBtn.click();
      }
    }

    // 7. Confirm Order Page Display
    await page.waitForURL((url) => url.pathname.includes("/orders/"), { timeout: 30000 });
    await expect(page.locator("text=Invoice, text=Order Confirmed, text=Thank you, text=Order Details").first()).toBeVisible({ timeout: 15000 });
  });
});
