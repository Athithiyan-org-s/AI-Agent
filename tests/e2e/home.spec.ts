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
