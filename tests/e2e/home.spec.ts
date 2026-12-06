import { test, expect } from '@playwright/test';

test('landing page shows public actions without the internal foundation card', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /your ai stack/i }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Get started' })).toHaveAttribute(
    'href',
    '/signup',
  );
  await expect(
    page.getByRole('link', { name: 'Create account' }),
  ).toHaveAttribute('href', '/signup');
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(2);
  for (const label of [
    'Platform foundation',
    'Authentication and workspaces',
    'Phase 04',
    'Supabase Auth',
    'Personal workspaces',
    'Organization teams',
  ]) {
    await expect(page.getByText(label, { exact: true })).toHaveCount(0);
  }
});

for (const [width, height] of [
  [1920, 1080],
  [1366, 768],
  [1280, 600],
  [768, 600],
  [390, 844],
  [320, 568],
  [844, 390],
]) {
  test(`landing page fits ${width}x${height} without scrolling or clipping`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('header')).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole('heading', { name: /your ai stack/i }),
    ).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: 'Get started' })).toBeInViewport({
      ratio: 1,
    });
    for (const feature of [
      'Model freedom',
      'Agent workspace',
      'Unified workflows',
    ]) {
      await expect(page.getByRole('heading', { name: feature })).toBeInViewport({
        ratio: 1,
      });
    }
    await expect(page.locator('.landing-features')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('footer')).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const root = document.documentElement;
          return (
            Math.max(root.scrollHeight, document.body.scrollHeight) <=
              window.innerHeight &&
            Math.max(root.scrollWidth, document.body.scrollWidth) <=
              window.innerWidth
          );
        }),
      )
      .toBe(true);
  });
}

test('readiness reaches the configured disposable Supabase Data API', async ({
  request,
}) => {
  const response = await request.get('/api/ready');
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('no-store');
  const body = await response.json();
  expect(body.data.status).toBe('ready');
  expect(body.data.checks.supabaseDataApi).toBe(true);
});
