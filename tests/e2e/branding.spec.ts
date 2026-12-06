import { expect, test } from '@playwright/test';

test('ThinkFrame branding and favicon render on public pages', async ({
  page,
  request,
}) => {
  const asset = await request.get('/brand/thinkframe.svg');
  expect(asset.ok()).toBe(true);
  expect(asset.headers()['content-type']).toContain('image/svg+xml');
  expect(await asset.text()).toContain('<title>ThinkFrame</title>');

  await page.goto('/');
  await expect(page).toHaveTitle('ThinkFrame');
  await expect(page.locator('meta[name="application-name"]')).toHaveAttribute(
    'content',
    'ThinkFrame',
  );
  await expect(page.getByText('Think beyond boundaries.')).toBeVisible();
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    'href',
    '/brand/thinkframe.svg',
  );

  for (const path of ['/', '/login', '/signup', '/forgot-password']) {
    await page.goto(path);
    const brand = page.getByRole('link', { name: 'ThinkFrame home' });
    await expect(brand).toBeVisible();
    await expect(brand).toHaveText('ThinkFrame');
    await expect(brand).toHaveAttribute('href', '/');
    await expect(brand.locator('.logo-mark')).toHaveCSS(
      'background-image',
      /thinkframe\.svg/,
    );
  }

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/login');
  await expect(
    page.getByRole('link', { name: 'ThinkFrame home' }),
  ).toBeVisible();
});
