// Supportartikelen van Blinqx (data/support-eblinqx.js): alleen verwijzingen naar support-eblinqx-connect.nl, gebruikt in het
// automatische antwoord op het forum en in het hulppaneel.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test('data/support-eblinqx.js: unieke paden en titels, alleen het eigen domein', () => {
  const w = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '..', 'data', 'support-eblinqx.js'), 'utf8'))(w);
  expect(w.SUPPORT_EBLINQX_BASIS).toBe('https://support-eblinqx-connect.nl/');
  expect(w.SUPPORT_EBLINQX.length).toBeGreaterThan(2000);
  const paden = new Set(), titels = new Set();
  for (const [prod, titel, pad, sam] of w.SUPPORT_EBLINQX) {
    expect(prod && titel && pad, pad).toBeTruthy();
    expect(pad).not.toMatch(/^https?:/);
    expect(paden.has(pad), pad).toBe(false); paden.add(pad);
    expect(titels.has(titel.toLowerCase()), titel).toBe(false); titels.add(titel.toLowerCase());
    expect(sam.length).toBeLessThanOrEqual(151);
  }
});

test('hulppaneel toont een supportartikel van Blinqx bij een softwarevraag', async ({ page }) => {
  await page.goto('/hulp.html');
  await page.fill('#vraag', 'Hoe stel ik de Ockto koppeling in en hoe nodig ik klanten uit?');
  await page.getByRole('button', { name: 'Zoek een antwoord' }).click();
  const blok = page.locator('#kb-antwoord');
  await expect(blok).toContainText('Uit de supportsite van Blinqx', { timeout: 20000 });
  await expect(blok.locator('a[href^="https://support-eblinqx-connect.nl/"]').first()).toBeVisible();
});

test('het forum laadt de supportartikelen op de achtergrond', async ({ page }) => {
  await page.goto('/index.html');
  await page.waitForFunction(() => (window.SUPPORT_EBLINQX || []).length > 2000, null, { timeout: 20000 });
});

test('het automatische antwoord gebruikt ook de pagina van Acception', async ({ page }) => {
  await page.goto('/index.html');
  await page.waitForFunction(() => (window.ACCEPTION || []).length > 1500, null, { timeout: 20000 });
  const hits = await page.evaluate(() => {
    const v = { id: 'x-test', titel: 'Funderingsrisico houten palen bij ABN AMRO', body: 'Welke eisen stelt ABN AMRO bij funderingsrisico en houten palen voor de bouwkundige keuring?', tags: ['fundering'], datum: '2026-12-10', antwoorden: [] };
    autoAnswer(v, true);
    return v.auto.hits.map(h => h.url || '');
  });
  expect(hits.some(u => u.startsWith('https://acception.nl/fundering/'))).toBe(true);
});

test('hulppaneel toont pagina van Acception bij een voorwaardenvraag', async ({ page }) => {
  await page.goto('/hulp.html');
  await page.fill('#vraag', 'Wat eisen geldverstrekkers bij funderingsrisico en houten palen?');
  await page.getByRole('button', { name: 'Zoek een antwoord' }).click();
  const blok = page.locator('#kb-antwoord');
  await expect(blok).toContainText('Uit Acception', { timeout: 20000 });
  await expect(blok.locator('.bron-acc a[href^="https://acception.nl/fundering"]').first()).toBeVisible();
});

test('hulppaneel toont begrip en rekenhulp CBI bij een vraag over besteedbaar inkomen', async ({ page }) => {
  await page.goto('/hulp.html');
  await page.fill('#vraag', 'Hoe bereken ik het consumptief besteedbaar inkomen (CBI) van mijn klant?');
  await page.getByRole('button', { name: 'Zoek een antwoord' }).click();
  const blok = page.locator('#kb-antwoord .bron-af');
  await expect(blok.locator('a[href="begrippen/#consumptief-besteedbaar-inkomen-cbi"]')).toBeVisible({ timeout: 20000 });
  await expect(blok.locator('a[href="rekentools.html#cbi"]')).toBeVisible();
});
