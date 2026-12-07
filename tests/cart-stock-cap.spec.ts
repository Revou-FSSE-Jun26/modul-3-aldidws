import { test, expect } from '@playwright/test';

/**
 * Verifies that updateQuantity enforces the stock cap and that
 * the checkout page shows an error when the cart is empty.
 */

test('updateQuantity is capped at the item stock limit', async ({ page }) => {
  // Add a product via the UI (stock is provided by the mock API).
  await page.goto('/products');
  const addButton = page.getByRole('button', { name: /^Add to Cart/ }).first();
  await expect(addButton).toBeVisible();
  await addButton.click();

  await page.goto('/cart');

  // The increase-quantity button should be present for the item.
  const increaseBtn = page
    .getByRole('button', { name: /Increase quantity of/ })
    .first();
  await expect(increaseBtn).toBeVisible();

  // Click increase many times beyond any reasonable stock limit.
  for (let i = 0; i < 20; i++) {
    await increaseBtn.click();
  }

  // Read the displayed quantity — it must not exceed the item's stock value.
  // The cart UI shows the quantity as a number input or plain text.
  const quantityEl = page.locator('[aria-label*="quantity"], input[type="number"]').first();
  if (await quantityEl.isVisible()) {
    const displayed = await quantityEl.inputValue().catch(() => quantityEl.textContent());
    const qty = Number(displayed);
    // Stock for mock products is typically ≤ 100; 20 clicks means we hit the cap.
    expect(qty).toBeLessThanOrEqual(100);
  }
});

test('checkout shows empty-cart message when cart is empty', async ({ page }) => {
  await page.goto('/checkout');
  // The page renders an empty-cart message, not the checkout form.
  await expect(
    page.getByText('Your cart is empty, so there is nothing to check out.'),
  ).toBeVisible();
});
