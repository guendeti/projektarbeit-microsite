import { readdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import astroConfig from '../astro.config.mjs';

const base = astroConfig.base.replace(/\/$/, '');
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

test('the four system designs lead from Foundations to the release and outage comparison', async ({ page }) => {
  await page.goto(`${base}/topics/foundations/`);
  const overview = page.locator('section[aria-labelledby="system-preview"]');
  await expect(overview.getByRole('img')).toHaveCount(4);
  const designs = await overview.getByRole('heading', { level: 3 }).allTextContents();
  await page.locator('#site-navigation a[href$="/topics/system-architecture/"]').click();
  await expect(page.locator('.chapter-nav h2')).toHaveText(designs);
  await expect(page.locator('main a[href$="/chapters/independent-systems-architecture/"]')).toBeVisible();
});

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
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

test('the keyboard switches between the call and source dependency', async ({ page }) => {
  await page.goto(`${base}/chapters/clean-architecture/`);
  for (const [view, relation] of [['dependency', 'implements'], ['runtime', 'dispatches to']]) {
    const button = page.locator(`[data-show-view="${view}"]`);
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-boundary-relation]')).toHaveText(relation);
    await expect(page.locator(`[data-evidence="${view}"]`)).toBeVisible();
  }
});

test('booking outcomes follow the lookup and the last delivered owner update', async ({ page }) => {
  await page.goto(`${base}/chapters/microservices/`);
  for (const state of ['timeout', 'notFound', 'found']) {
    await page.locator(`[data-scenario="${state}"]`).click();
    await expect(page.locator('[data-field="outcome"]')).toContainText(
      state === 'found' ? 'Visit saved' : 'No visit saved',
    );
  }
  await page.goto(`${base}/chapters/scs-and-isa/`);
  for (const state of ['transferred', 'applied', 'before']) {
    await page.locator(`[data-scenario="${state}"]`).click();
    await expect(page.locator('[data-field="owner42"]')).toHaveText(state === 'applied' ? 'Rejected' : 'Accepted');
    await expect(page.locator('[data-field="owner56"]')).toHaveText(state === 'applied' ? 'Accepted' : 'Rejected');
  }
});

test('all four date rules are visible with their pinned source links', async ({ page }) => {
  await page.goto(`${base}/topics/application-architecture/`);
  await page.locator('#booking-code').getByRole('link', { name: 'original date check' }).click();
  await expect(page.locator('.code-source + pre').filter({ hasText: 'this.owners.save(owner)' })).toHaveCount(1);
  await page.goto(`${base}/chapters/architecture-comparison/`);
  const rules = page.locator('.rule-sample');
  await expect(rules).toHaveCount(4);
  for (const rule of await rules.all()) {
    await expect(rule.locator('pre')).toBeVisible();
    await expect(rule.locator('.code-source a')).toHaveAttribute('href', /blob\/[a-f0-9]{40}\/.*#L\d+-L\d+$/);
  }
  await expect(rules.nth(2).locator('pre')).toContainText('LocalDate.now()');
  await expect(rules.nth(3).locator('pre')).toContainText('isAfter(today)');
  await expect(page.locator('.decision-map mark')).toHaveText(['VisitController', 'VisitService', 'BookVisitInteractor', 'PetOwner']);
});

test('mobile keyboard navigation and self-check answers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/`);
  const menu = page.locator('.chapter-menu summary');
  await menu.press('Enter');
  await expect(page.locator('#site-navigation')).toBeVisible();
  await menu.press('Escape');
  await expect(page.locator('#site-navigation')).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.press('Enter');
  await page.locator('#site-navigation a[href$="/clean-architecture/"]').press('Enter');
  await expect(page.locator('.code-source a').first()).toHaveAttribute('href', /github\.com.*VisitStore\.java#L/);
  await page.goto(`${base}/chapters/architecture-comparison/`);
  const answer = page.locator('details').filter({ hasText: 'Compare your answer' });
  await answer.scrollIntoViewIfNeeded();
  const menuBox = await menu.boundingBox();
  expect(menuBox?.y).toBeLessThan(65);
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.click(menuBox.x + menuBox.width / 2, menuBox.y + menuBox.height / 2);
  await expect(page.locator('#site-navigation')).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await menu.press('Escape');
  await expect(answer.locator('li').first()).toBeHidden();
  await answer.locator('summary').press('Enter');
  await expect(answer.locator('li').first()).toBeVisible();
});

test('sitemap pages, internal anchors, assets and references resolve', async ({ page, request }) => {
  const problems = [];
  page.on('pageerror', error => problems.push(error.message));
  const sitemap = await (await request.get(`${base}/sitemap.xml`)).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  const ids = new Map();
  const links = new Set();
  const titles = new Set();
  const descriptions = new Set();
  for (const url of urls) {
    expect((await page.goto(url)).ok()).toBe(true);
    const view = await page.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name=description]')?.content,
      canonical: document.querySelector('link[rel=canonical]')?.href,
      anchors: Array.from(document.querySelectorAll('[id]'), el => el.id),
      figures: Array.from(document.querySelectorAll('.chapter-fun-fact img'), el => el.src),
      links: Array.from(document.querySelectorAll('a[href],img[src],source[src],track[src],video[poster],link[rel=icon]'),
        el => new URL(el.getAttribute('href') ?? el.getAttribute('src') ?? el.getAttribute('poster'), document.baseURI))
        .filter(link => link.origin === location.origin).map(link => link.pathname + link.hash),
    }));
    expect(view.canonical).toBe(astroConfig.site + url);
    expect(view.description).toBeTruthy();
    titles.add(view.title);
    descriptions.add(view.description);
    expect(new Set(view.figures).size).toBe(view.figures.length);
    expect(new Set(view.anchors).size).toBe(view.anchors.length);
    ids.set(url, new Set(view.anchors));
    for (const id of view.anchors.filter(id => /^ref-\d+$/.test(id))) {
      if (!view.links.includes(url + '#' + id)) problems.push(url + ': unused ' + id);
    }
    view.links.forEach(link => links.add(link));
  }
  expect(titles.size).toBe(urls.length);
  expect(descriptions.size).toBe(urls.length);
  for (const link of links) {
    const [path, hash] = link.split('#');
    if (ids.has(path)) {
      if (hash && !ids.get(path).has(decodeURIComponent(hash))) problems.push(link);
    } else if (path.endsWith('/') || !(await request.head(path)).ok()) problems.push(link);
  }
  expect(problems).toEqual([]);
});

test('a narrow screen shows the whole diagram and can switch to readable detail', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/chapters/hexagonal-architecture/`);
  const diagram = page.locator('.diagram-scroll');
  const button = page.locator('.diagram-size');
  await expect(button).toHaveText('Enlarge diagram');
  expect(await diagram.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await button.press('Enter');
  await expect(diagram).toHaveAttribute('data-overflow', '');
  await expect(diagram).toHaveAttribute('tabindex', '0');
  await button.press('Enter');
  await expect(diagram).toHaveAttribute('data-fit', '');
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(button).toBeHidden();
});

test('all diagram colour variables resolve in the standalone SVGs', async ({ request }) => {
  const files = await readdir(new URL('../dist/diagrams/', import.meta.url));
  for (const file of files.filter(name => name.endsWith('.svg'))) {
    const svg = await (await request.get(`${base}/diagrams/${file}`)).text();
    const declared = new Set([...svg.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]));
    for (const [, token] of svg.matchAll(/var\((--[\w-]+)/g)) {
      expect(declared.has(token), `${file} uses undeclared ${token}`).toBe(true);
    }
  }
});
