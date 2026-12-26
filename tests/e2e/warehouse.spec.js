import { expect, test } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } }); // no camera or van movement, so runs are the same

async function register(page) {
  await page.goto('/');
  await page.getByLabel('Email').fill(`user-${crypto.randomUUID()}@example.com`);
  await page.getByLabel('Password').fill('Passw0rd!');
  await page.getByRole('button', { name: 'Create account' }).click();
}

test('full workflow: register, send an order, deliver it, log out', async ({ page }) => {
  await register(page);
  await page.getByRole('button', { name: /Paracetamol/ }).click();
  await page.getByLabel('Pharmacy').selectOption('Green Pharmacy');
  await page.getByLabel('Packs to send').fill('30');
  await page.getByRole('button', { name: 'Send order' }).click();
  await expect(page.getByText('Order sent.')).toBeVisible();
  await expect(page.locator('.stock')).toHaveText('170 packs in stock');
  await page.getByRole('button', { name: 'Back to all stock' }).click();
  await page.getByRole('button', { name: 'Mark delivered' }).click();
  await expect(page.getByText('Green Pharmacy, delivered')).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});

test('3D warehouse: clicking a rack opens its medicine', async ({ page }) => {
  await register(page);
  await expect(page.getByRole('heading', { name: 'Stock' })).toBeVisible();
  // Search the picture for a point where the cursor becomes a hand. That point is a rack.
  const spot = () => page.locator('canvas').evaluate((canvas) => {
    for (let y = 100; y < canvas.clientHeight; y += 10) {
      for (let x = 100; x < canvas.clientWidth; x += 10) {
        canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y }));
        if (canvas.style.cursor === 'pointer') return { x, y };
      }
    }
    return null;
  });
  await expect.poll(spot).not.toBeNull();
  const { x, y } = await spot();
  await page.mouse.click(x, y);
  await expect(page.getByRole('heading', { name: 'Send to a pharmacy' })).toBeVisible();
});

test('an order larger than the stock is refused', async ({ page }) => {
  await register(page);
  await page.getByRole('button', { name: /Omeprazole/ }).click();
  await page.getByLabel('Packs to send').fill('200');
  await page.getByRole('button', { name: 'Send order' }).click();
  await expect(page.getByRole('alert')).toHaveText('Only 40 packs in stock');
});

test('mocked API: a server failure shows a message', async ({ page }) => {
  await page.route('**/api/orders', (route) => (route.request().method() === 'POST'
    ? route.fulfill({ status: 500, json: { error: 'Internal server error' } }) : route.continue()));
  await register(page);
  await page.getByRole('button', { name: /Cetirizine/ }).click();
  await page.getByRole('button', { name: 'Send order' }).click();
  await expect(page.getByRole('alert')).toHaveText('Internal server error');
});
