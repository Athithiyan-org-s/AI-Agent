import { expect, test } from '@playwright/test';

test('help and sidebar preference work on desktop and mobile', async ({
  page,
}) => {
  const email = process.env.E2E_TEST_EMAIL;
  const password = process.env.E2E_TEST_PASSWORD;
  if (!email || !password)
    throw new Error('Disposable E2E credentials are missing.');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await expect(page.locator('[data-auth-hydrated="true"]')).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/app(?:$|\/)/);
  await expect(page.locator('[data-app-shell-hydrated="true"]')).toBeVisible();

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Expand sidebar' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Help & support' }).click();
  await expect(page).toHaveURL(/\/app\/help$/);
  await expect(
    page.getByRole('heading', { name: 'Get help with your workspace' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Help & support',
  );

  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const drawer = page.getByRole('dialog', { name: 'Application navigation' });
  await expect(drawer.getByText('Team', { exact: true })).toBeVisible();
  await expect(
    drawer.getByText('Workspace settings', { exact: true }),
  ).toBeVisible();
  await expect(
    drawer.getByRole('link', { name: 'Help & support' }),
  ).toBeVisible();
  await drawer.getByRole('link', { name: 'Help & support' }).click();
  await expect(drawer).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(375);
});
