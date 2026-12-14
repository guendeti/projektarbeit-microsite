import { readdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import astroConfig from '../astro.config.mjs';

const base = astroConfig.base;
const menuLinks = '.sidebar .site-name, #site-navigation a';

test('the published HTML pages match the site menu', async ({ page }) => {
  const files = await readdir(new URL('../dist/', import.meta.url), { recursive: true });
  const publishedRoutes = files
    .map(file => file.replaceAll('\\', '/'))
    .filter(file => file.endsWith('.html'))
    .map(file => `${base}/${file.replace(/(^|\/)index\.html$/, '$1')}`);

  await page.goto(`${base}/`);
  const menuRoutes = await page.locator(menuLinks).evaluateAll(links =>
    links.map(link => new URL(link.href).pathname),
  );
  expect(publishedRoutes.sort()).toEqual(menuRoutes.sort());
});

for (const width of [320, 390, 1024, 1440]) {
  test(`content stays in the shared column at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${base}/`);
    const routes = await page.locator(menuLinks).evaluateAll(links =>
      links.map(link => new URL(link.href).pathname),
    );
    let sharedEdges;

    for (const route of routes) {
      await test.step(route, async () => {
        const response = await page.goto(route);
        expect(response?.ok(), `Could not load ${route}`).toBe(true);
        const content = page.locator('.page-content');
        await expect(content).toBeVisible();
        const { left, right, issues } = await content.evaluate(async column => {
          for (const disclosure of column.querySelectorAll('details')) disclosure.open = true;
          await document.fonts.ready;

          const { left, right } = column.getBoundingClientRect();
          const issues = [];
          const tolerance = 1;
          if (document.documentElement.scrollWidth > window.innerWidth) {
            issues.push('The page scrolls horizontally');
          }

          const fullWidth = 'h1, h2, h3, p, ul, ol, figure, aside, pre, #tldr, .chapter, .atlas, .booking-recording, .interaction, .table-scroll, .chapter-navigation, .chapter-note, .architecture-detail';
          const elements = column.querySelectorAll(
            ':scope > *, :scope > .chapter > *, .surface, .chapter-speech-bubble, .diagram-scroll, .table-scroll, video',
          );
          for (const element of elements) {
            if (!element.checkVisibility()) continue;
            const rect = element.getBoundingClientRect();
            const label = `${element.tagName.toLowerCase()} ${element.id || element.className}`.trim();
            if (rect.left < left - tolerance || rect.right > right + tolerance) {
              issues.push(`${label} extends beyond the content column`);
            }
            const isContentBlock = element.parentElement === column ||
              element.parentElement.matches('.page-content > .chapter');
            if (isContentBlock && element.matches(fullWidth) &&
                (Math.abs(rect.left - left) > tolerance || Math.abs(rect.right - right) > tolerance)) {
              issues.push(`${label} does not align with both content edges`);
            }
          }

          for (const bubble of column.querySelectorAll('.chapter-speech-bubble')) {
            if (!bubble.checkVisibility()) continue;
            const shadow = getComputedStyle(bubble).boxShadow;
            const offset = /^rgb\(0, 0, 0\) (\d+(?:\.\d+)?)px \1px 0px 0px$/.exec(shadow);
            if (!offset || Number(offset[1]) === 0) {
              issues.push(`Speech bubble must have a hard black shadow: ${shadow}`);
            } else if (Math.abs(bubble.getBoundingClientRect().right + Number(offset[1]) - right) > tolerance) {
              issues.push('The speech bubble shadow does not end at the content edge');
            }
          }

          return { left, right, issues };
        });

        sharedEdges ??= { left, right };
        expect.soft(Math.abs(left - sharedEdges.left), `${route} left content edge`).toBeLessThanOrEqual(1);
        expect.soft(Math.abs(right - sharedEdges.right), `${route} right content edge`).toBeLessThanOrEqual(1);
        expect.soft(issues, `${route} at ${width}px`).toEqual([]);
      });
    }
  });
}
