// Trainingen Blinqx Academy op de e-learningpagina: elf trainingen met link naar Blinqx, in een nieuw tabblad.
const { test, expect } = require('@playwright/test');

test('e-learning: sectie Trainingen Blinqx Academy met links naar de Academy', async ({ page }) => {
  await page.goto('/elearning.html');
  const sectie = page.locator('#academy');
  await expect(sectie.getByRole('heading', { name: 'Trainingen Blinqx Academy' })).toBeVisible();
  const items = sectie.locator('#academy-lijst li');
  await expect(items).toHaveCount(11);
  const links = await sectie.locator('#academy-lijst a').evaluateAll(l => l.map(a => [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('rel')]));
  for (const [href, target, rel] of links) {
    expect(href).toMatch(/^https:\/\/verzekeringhypotheek\.blinqx\.tech\/academy\//);
    expect(target).toBe('_blank');
    expect(rel).toContain('noopener');
  }
  await expect(sectie).toContainText('Combinatietraining: Advieskwaliteit & Fastlane');
});
