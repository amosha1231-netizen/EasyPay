// End-to-end check in a real browser: create a bill, split it, open a friend's link.
// Run: npm run e2e   (needs Playwright: npm i --no-save playwright && npx playwright install chromium)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

let server, browser, base;

before(async () => {
  server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    try {
      const body = await readFile(join(root, path.endsWith('/') ? path + 'index.html' : path));
      res.writeHead(200, { 'content-type': types[extname(path) || '.html'] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function newPage() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Fonts come from Google; the test should not depend on the network.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return { page, errors };
}

test('create a bill, add a discount, round, and open a friend link', async () => {
  const { page, errors } = await newPage();
  await page.goto(base);
  await page.fill('#my-name', 'עמוס');
  await page.click('text=+ חשבון חדש');

  await page.fill('.title-input', 'פיצה');
  await page.fill('#person-input', 'דנה, יואב');
  await page.click('button:has-text("הוספה")');
  assert.equal(await page.locator('.chip.person').count(), 3);

  await page.click('button:has-text("+ פריט")');
  await page.fill('.item-name', 'מגש');
  await page.fill('.item-price', '100');
  // Live preview: unassigned item is split between all three.
  await page.waitForSelector('.preview-list li');
  assert.deepEqual(await page.locator('.preview-list .amount').allTextContents(), ['₪33.34', '₪33.33', '₪33.33']);

  await page.fill('.discount-input', '15');
  assert.deepEqual(await page.locator('.preview-list .amount').allTextContents(), ['₪28.34', '₪28.33', '₪28.33']);
  assert.equal(await page.locator('.sticky-total .amount').textContent(), '₪85');

  await page.click('text=לסיכום ←');
  await page.waitForSelector('.big-total');
  assert.equal(await page.locator('.big-total').textContent(), '₪85');

  await page.check('.switch input');
  // Friends pay ₪28 each; the payer (first) absorbs the agorot.
  assert.deepEqual(await page.locator('.person-card summary .amount').allTextContents(), ['₪29', '₪28', '₪28']);

  // Friend link opens straight on that friend's share.
  const msgHref = await page.locator('.person-card a.whatsapp').first().getAttribute('href');
  const personal = decodeURIComponent(msgHref).match(/https?:\/\/\S+#\/s\/\S+/)[0];
  const friend = await newPage();
  await friend.page.goto(personal);
  await friend.page.waitForSelector('.mine');
  assert.match(await friend.page.locator('.mine .muted').first().textContent(), /דנה/);
  assert.match(await friend.page.locator('.mine .big-total').textContent(), /^₪\d+$/);
  assert.match(await friend.page.locator('.mine .breakdown').textContent(), /הנחה/);

  // Same group, new bill.
  await page.click('text=+ חשבון חדש עם אותם אנשים');
  await page.waitForSelector('.title-input');
  assert.equal(await page.locator('.chip.person').count(), 3);

  assert.deepEqual(errors, []);
  assert.deepEqual(friend.errors, []);
});

test('a broken link shows a friendly message', async () => {
  const { page, errors } = await newPage();
  await page.goto(base + '#/s/not-a-real-bill');
  await page.waitForSelector('text=הקישור לא תקין');
  assert.deepEqual(errors, []);
});

test('inside the store app, links point to the public site and sharing uses the phone', async () => {
  const { page, errors } = await newPage();
  // Stand-in for what the iOS/Android shell injects.
  await page.addInitScript(() => {
    window.__shared = [];
    window.Capacitor = { isNativePlatform: () => true, Plugins: { Share: { share: async (o) => { window.__shared.push(o.text); } } } };
  });
  await page.goto(base);
  assert.equal(await page.locator('.legal a').getAttribute('href'), 'https://amosha1231-netizen.github.io/EasyPay/privacy.html');

  await page.click('text=+ חשבון חדש');
  await page.fill('#person-input', 'דנה');
  await page.click('button:has-text("הוספה")');
  await page.click('button:has-text("+ פריט")');
  await page.fill('.item-price', '50');
  await page.click('text=לסיכום ←');
  await page.waitForSelector('.big-total');

  const msgHref = decodeURIComponent(await page.locator('.person-card a.whatsapp').first().getAttribute('href'));
  assert.match(msgHref, /https:\/\/amosha1231-netizen\.github\.io\/EasyPay\/#\/s\//);

  await page.click('text=שיתוף לקבוצה');
  const shared = await page.evaluate(() => window.__shared);
  assert.equal(shared.length, 1);
  assert.match(shared[0], /https:\/\/amosha1231-netizen\.github\.io\/EasyPay\/#\/s\//);
  assert.deepEqual(errors, []);
});
