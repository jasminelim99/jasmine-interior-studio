// End-to-end customer journey + admin checks, run on desktop, iPad and mobile.
// Usage: start the app (npm run build && npm start), then:
//   BASE_URL=http://localhost:3001 ADMIN_PASSWORD=melle-admin npm run test:e2e
import { createRequire } from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';

// Loaded via require so a globally installed Playwright also works.
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL ?? 'http://localhost:3001';
const PASSWORD = process.env.ADMIN_PASSWORD ?? 'melle-admin';
const OUT = 'test-results';
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  ipad: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};

const results = [];
const check = async (vp, name, fn) => {
  try {
    await fn();
    results.push({ vp, name, ok: true });
    console.log(`  ✓ ${name}`);
  } catch (e) {
    results.push({ vp, name, ok: false, error: e.message });
    console.log(`  ✗ ${name}\n      ${e.message.split('\n')[0]}`);
  }
};

const noOverflow = async (page, label) => {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(over <= 0, `${label}: page scrolls horizontally by ${over}px`);
};
const cartCount = (page) => page.locator('.cart-link__count').innerText();
const CARD = '.product-card:not(.product-card--skeleton)';
const shot = (page, vp, name) => page.screenshot({ path: `${OUT}/${vp}-${name}.png`, fullPage: true });

const browser = await chromium.launch();

for (const [vp, opts] of Object.entries(VIEWPORTS)) {
  console.log(`\n[${vp}]`);
  const ctx = await browser.newContext({ ...opts, deviceScaleFactor: 1 });
  ctx.setDefaultTimeout(8000);
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  let orderNumber = '';

  await check(vp, 'Homepage loads with hero, categories and signature products', async () => {
    await page.goto(BASE + '/');
    await page.getByRole('heading', { name: 'Artisan Cakes & Desserts' }).waitFor();
    assert.equal(await page.locator('.category-shortcut').count(), 5);
    await page.locator(CARD).first().waitFor();
    assert.equal(await page.locator(CARD).count(), 6);
    await noOverflow(page, 'home');
    await shot(page, vp, '01-home');
  });

  await check(vp, 'Mobile/desktop navigation reaches About section', async () => {
    if (vp !== 'desktop' && (await page.locator('.site-header__toggle').isVisible())) {
      await page.locator('.site-header__toggle').click();
    }
    await page.locator('#site-nav').getByRole('link', { name: 'About', exact: true }).click();
    await page.waitForFunction(() => {
      const r = document.getElementById('about')?.getBoundingClientRect();
      return r && r.top < window.innerHeight && r.bottom > 0;
    });
  });

  await check(vp, 'Header search finds desserts and opens results', async () => {
    await page.goto(BASE + '/');
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('searchbox', { name: 'Search desserts' }).fill('tiramisu');
    await page.locator('.search-results a', { hasText: 'Classic Tiramisu' }).waitFor();
    await noOverflow(page, 'search');
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/menu\?q=tiramisu/);
    await page.getByText('Results for “tiramisu”').waitFor();
    const names = await page.locator(CARD).locator('.product-card__name').allInnerTexts();
    assert.ok(names.length >= 2, 'results shown');
    assert.ok(names.includes('Classic Tiramisu'));
    assert.ok(!names.includes('Butter Croissant'));
  });

  await check(vp, 'Category shortcut opens the filtered menu', async () => {
    await page.goto(BASE + '/');
    await page.locator('.category-shortcut', { hasText: 'Pastries' }).click();
    await page.waitForURL(/\/menu\?category=pastries/);
    await page.locator('.chip[aria-pressed=true]', { hasText: 'Pastries' }).waitFor();
    await page.locator(CARD, { hasText: 'Butter Croissant' }).waitFor();
    const names = await page.locator('.product-card__name').allInnerTexts();
    assert.ok(names.includes('Butter Croissant'), 'croissant shown');
    assert.ok(!names.includes('Classic Tiramisu'), 'other categories hidden');
  });

  await check(vp, '"Order Now" navigates to the menu; category filter works', async () => {
    await page.goto(BASE + '/');
    await page.locator('.hero').getByRole('link', { name: 'Order Now' }).click();
    await page.waitForURL(/\/menu$/);
    await page.locator('.menu-group__title').first().waitFor();
    const all = await page.locator(CARD).count();
    await page.getByRole('button', { name: 'Tiramisu', exact: true }).click();
    await page.waitForURL(/category=tiramisu/);
    await page.getByRole('button', { name: 'Tiramisu', exact: true }).and(page.locator('[aria-pressed=true]')).waitFor();
    const filtered = await page.locator(CARD).count();
    assert.ok(filtered > 0 && filtered < all, `filtered ${filtered} of ${all}`);
    await noOverflow(page, 'menu');
    await shot(page, vp, '02-menu-tiramisu');
  });

  await check(vp, 'Sold-out product cannot be added', async () => {
    await page.goto(BASE + '/menu?category=signature-cakes');
    const card = page.locator('.product-card', { hasText: 'Hazelnut Praline' });
    await card.waitFor();
    assert.ok(await card.getByRole('button').isDisabled());
    assert.equal((await card.getByRole('button').innerText()).trim().toUpperCase(), 'SOLD OUT');
  });

  await check(vp, 'Product details: choose size + quantity, add to cart', async () => {
    await page.getByRole('link', { name: 'Strawberry Fraisier' }).click();
    await page.waitForURL(/\/menu\/strawberry-fraisier/);
    await page.getByRole('radio', { name: /6" Whole cake/ }).check();
    await page.getByRole('button', { name: /Increase quantity/ }).click();
    const btn = page.getByRole('button', { name: /Add to Cart · RM 237\.80/ });
    await btn.waitFor();
    await noOverflow(page, 'product');
    await shot(page, vp, '03-product');
    await btn.click();
    await page.locator('.toast').waitFor();
    assert.equal(await cartCount(page), '2');
  });

  await check(vp, 'Quick-add from product card', async () => {
    await page.goto(BASE + '/menu?category=tiramisu');
    await page.getByRole('button', { name: 'Add Classic Tiramisu to cart' }).click();
    await page.locator('.toast').waitFor();
    assert.equal(await cartCount(page), '3');
  });

  await check(vp, 'Cart: totals, quantity changes and removal update automatically', async () => {
    await page.goto(BASE + '/cart');
    const subtotal = page.getByTestId('cart-subtotal');
    await page.waitForFunction(() => document.querySelector('[data-testid=cart-subtotal]')?.textContent === 'RM 254.70');
    await page.getByRole('button', { name: 'Increase quantity of Classic Tiramisu' }).click();
    assert.equal(await subtotal.innerText(), 'RM 271.60');
    assert.equal(await cartCount(page), '4');
    await page.getByRole('button', { name: 'Decrease quantity of Classic Tiramisu' }).click();
    assert.equal(await subtotal.innerText(), 'RM 254.70');
    await noOverflow(page, 'cart');
    await shot(page, vp, '04-cart');
    await page.getByRole('button', { name: 'Remove Classic Tiramisu from cart' }).click();
    assert.equal(await subtotal.innerText(), 'RM 237.80');
    assert.equal(await page.getByTestId('cart-total').innerText(), 'RM 237.80');
    assert.equal(await cartCount(page), '2');
  });

  await check(vp, 'Checkout validates required fields', async () => {
    await page.getByRole('button', { name: 'Proceed to Checkout' }).click();
    await page.waitForURL(/\/checkout/);
    await page.getByRole('button', { name: /Place Order/ }).click();
    await page.getByText('Please enter your name.').waitFor();
    await page.getByText('Please enter your phone number.').waitFor();
    await page.locator('#f-customerName').fill('Nur Aisyah');
    await page.locator('#f-phone').fill('12ab');
    await page.getByRole('radio', { name: /Delivery/ }).check();
    await page.locator('#f-address').waitFor();
    await page.getByRole('button', { name: /Place Order/ }).click();
    await page.getByText('Please enter a valid phone number', { exact: false }).waitFor();
    await page.getByText('Please enter your full delivery address.').waitFor();
    assert.equal(page.url().endsWith('/checkout'), true);
  });

  await check(vp, 'Delivery address only shown for delivery; fee applied', async () => {
    await page.getByRole('radio', { name: /Pickup/ }).check();
    assert.equal(await page.locator('#f-address').count(), 0);
    assert.equal(await page.getByTestId('checkout-total').innerText(), 'RM 237.80');
    await page.getByRole('radio', { name: /Delivery/ }).check();
    assert.equal(await page.getByTestId('checkout-total').innerText(), 'RM 245.80');
  });

  await check(vp, 'Submit order → confirmation with order number, items and total', async () => {
    await page.locator('#f-phone').fill('012-345 6789');
    await page.locator('#f-address').fill('No. 1, Jalan Contoh, 50000 Kuala Lumpur');
    await page.locator('#f-instructions').fill(`Please write "Joyeux anniversaire" (${vp})`);
    await noOverflow(page, 'checkout');
    await shot(page, vp, '05-checkout');
    await page.getByRole('button', { name: /Place Order · RM 245\.80/ }).click();
    await page.waitForURL(/\/order\/ML-/);
    orderNumber = (await page.getByTestId('order-number').innerText()).trim();
    assert.match(orderNumber, /^ML-\d{6}-[A-Z0-9]{5}$/);
    assert.equal(await page.getByTestId('order-total').innerText(), 'RM 245.80');
    await page.locator('.order-table').getByText('6" Whole cake').waitFor();
    assert.equal(await cartCount(page), '0');
    await noOverflow(page, 'confirmation');
    await shot(page, vp, '06-confirmation');
  });

  await check(vp, 'Confirmation survives a page reload (order persisted)', async () => {
    await page.reload();
    await page.getByTestId('order-number').waitFor();
    assert.equal(await page.getByTestId('order-number').innerText(), orderNumber);
  });

  await check(vp, 'Track order page lists the recent order', async () => {
    await page.goto(BASE + '/track');
    const link = page.locator('.track__recent a', { hasText: orderNumber });
    await link.waitFor();
    await noOverflow(page, 'track');
    await shot(page, vp, '06b-track');
    await page.locator('#track-number').fill('nonsense');
    await page.getByRole('button', { name: 'Track', exact: true }).click();
    await page.getByText('Enter an order number like').waitFor();
    await page.locator('#track-number').fill(orderNumber.toLowerCase());
    await page.getByRole('button', { name: 'Track', exact: true }).click();
    await page.waitForURL(new RegExp(`/order/${orderNumber}$`));
  });

  await check(vp, 'Empty cart state; checkout redirects to cart when empty', async () => {
    await page.goto(BASE + '/checkout');
    await page.waitForURL(/\/cart$/);
    await page.getByRole('heading', { name: 'Your cart is empty' }).waitFor();
    await shot(page, vp, '07-empty-cart');
  });

  await check(vp, 'Admin: wrong password rejected, correct password signs in', async () => {
    await page.goto(BASE + '/admin');
    await page.locator('#admin-password').fill('wrong');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByText('Incorrect password.').waitFor();
    await page.locator('#admin-password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('heading', { name: 'Orders', exact: true }).waitFor();
  });

  await check(vp, 'Admin: sees the new order with full details, updates status', async () => {
    const card = page.locator('[data-testid=admin-order]', { hasText: orderNumber });
    await card.waitFor();
    const text = await card.innerText();
    for (const s of ['Nur Aisyah', '012-345 6789', 'Jalan Contoh', 'Strawberry Fraisier', 'Joyeux anniversaire', 'RM 245.80', 'Delivery']) {
      assert.ok(text.toLowerCase().includes(s.toLowerCase()), `order card shows ${s}`);
    }
    await card.locator('select').selectOption('preparing');
    await card.locator('.status--preparing').waitFor();
    await noOverflow(page, 'admin orders');
    await shot(page, vp, '08-admin-orders');
    await page.reload();
    await page.locator('[data-testid=admin-order]', { hasText: orderNumber }).locator('.status--preparing').waitFor();
  });

  await check(vp, 'Admin: mark product sold out → customers cannot order it; restore', async () => {
    await page.getByRole('tab', { name: 'Menu Management' }).click();
    const sw = page.getByRole('switch', { name: 'Butter Croissant available' });
    await sw.waitFor();
    assert.ok(await sw.isChecked());
    await sw.click({ force: true });
    await page.waitForFunction(() =>
      [...document.querySelectorAll('[data-testid=admin-product]')].some((r) => r.textContent.includes('Butter Croissant') && r.textContent.includes('Sold out')));
    await noOverflow(page, 'admin menu');
    await shot(page, vp, '09-admin-menu');

    const shop = await ctx.newPage();
    await shop.goto(BASE + '/menu?category=pastries');
    const btn = shop.locator('.product-card', { hasText: 'Butter Croissant' }).getByRole('button');
    await btn.waitFor();
    assert.ok(await btn.isDisabled(), 'croissant disabled for customers');
    await shop.close();

    await sw.click({ force: true });
    await page.waitForFunction(() =>
      [...document.querySelectorAll('[data-testid=admin-product]')].some((r) => r.textContent.includes('Butter Croissant') && r.textContent.includes('Available')));
  });

  await check(vp, 'Admin: edit product price via form', async () => {
    const row = page.locator('[data-testid=admin-product]', { hasText: 'Iced Lemon Tea' });
    await row.getByRole('button', { name: 'Edit' }).click();
    const dialog = page.locator('dialog[open]');
    await dialog.waitFor();
    await shot(page, vp, '10-admin-edit');
    await dialog.locator('#pf-price').fill('9.50');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await dialog.waitFor({ state: 'detached' });
    await row.getByText('RM 9.50').waitFor();
    // restore
    await row.getByRole('button', { name: 'Edit' }).click();
    await page.locator('dialog[open] #pf-price').fill('9.00');
    await page.locator('dialog[open]').getByRole('button', { name: 'Save changes' }).click();
    await row.getByText('RM 9.00').waitFor();
  });

  await check(vp, 'No uncaught JavaScript errors', async () => {
    assert.deepEqual(consoleErrors, []);
  });

  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed across ${Object.keys(VIEWPORTS).length} viewports.`);
fs.writeFileSync(`${OUT}/e2e-results.json`, JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
