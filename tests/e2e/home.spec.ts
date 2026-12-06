import { test, expect } from '@playwright/test'; test('landing page displays foundation status', async ({ page }) => { await page.goto('/'); await expect(page.getByRole('heading', { name: /your ai stack/i })).toBeVisible(); });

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
