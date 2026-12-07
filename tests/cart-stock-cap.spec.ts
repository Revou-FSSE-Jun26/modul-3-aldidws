import { test, expect } from '@playwright/test';

/**
 * Verifies that updateQuantity enforces the stock cap and that
 * the checkout page shows an error when the cart is empty.
 */

test('updateQuantity is capped at the item stock limit', async ({ page }) => {
  // Add a product via the UI (stock is provided by the live/mock API).
  await page.goto('/products');
  const addButton = page.getByRole('button', { name: /^Add to Cart/ }).first();
  await expect(addButton).toBeVisible();
  await addButton.click();

  await page.goto('/cart');

  // The increase-quantity button must be present for the first cart item.
  const increaseBtn = page
    .getByRole('button', { name: /Increase quantity of/ })
    .first();
  await expect(increaseBtn).toBeVisible();

  // Click increase many times beyond any reasonable stock limit.
  for (let i = 0; i < 20; i++) {
    // Stop clicking once the button is disabled (stock cap reached).
    if (await increaseBtn.isDisabled()) break;
    await increaseBtn.click();
  }

  // The quantity span sits between the decrease and increase buttons inside
  // the same flex container row. Locate it via its sibling relationship to
  // the increase button we already have a handle to.
  const quantitySpan = increaseBtn.locator('xpath=preceding-sibling::span[1]');
  await expect(quantitySpan).toBeVisible();
  const displayed = await quantitySpan.textContent();
  const qty = Number(displayed?.trim());
  // The increase button is disabled at the stock cap, so qty must equal the
  // stock value. We assert it's a positive integer <= 1000 (any real product).
  expect(qty).toBeGreaterThan(0);
  expect(qty).toBeLessThanOrEqual(1000);
  // After 20 clicks the button must be disabled (we hit the cap).
  await expect(increaseBtn).toBeDisabled();
});

test('checkout shows empty-cart message when cart is empty', async ({ page }) => {
  await page.goto('/checkout');
  // The page renders an empty-cart message, not the checkout form.
  await expect(
    page.getByText('Your cart is empty, so there is nothing to check out.'),
  ).toBeVisible();
});
