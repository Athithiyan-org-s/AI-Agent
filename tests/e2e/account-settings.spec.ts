import { expect, test } from '@playwright/test';

test('account settings use the authenticated shell and existing account flows', async ({
  page,
}) => {
  const email = process.env.E2E_TEST_EMAIL;
  const password = process.env.E2E_TEST_PASSWORD;
  if (!email || !password)
    throw new Error('Disposable E2E credentials are missing.');

  await page.goto('/login');
  await expect(page.locator('[data-auth-hydrated="true"]')).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/app(?:$|\/)/);
  await expect(page.locator('[data-app-shell-hydrated="true"]')).toBeVisible();
  await page.getByRole('button', { name: /Open account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Account settings' }).click();
  await expect(page).toHaveURL(/\/app\/account-settings$/);

  const main = page.getByRole('main');
  await expect(
    main.getByRole('heading', { name: 'Manage your account' }),
  ).toBeVisible();
  await expect(main.getByText(email, { exact: true })).toBeVisible();
  await expect(main.getByText('Verified email', { exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Edit profile' })).toHaveAttribute(
    'href',
    '/app/profile',
  );
  await expect(
    main.getByRole('link', { name: 'Request a password reset' }),
  ).toHaveAttribute('href', '/forgot-password');
  await expect(
    main.getByRole('link', { name: 'Manage workspaces' }),
  ).toHaveAttribute('href', '/app/workspaces');

  const theme = main.getByLabel('Appearance theme', { exact: true });
  await expect(theme).toBeEnabled();
  await theme.selectOption('dark');
  await expect(page.getByLabel('Theme', { exact: true })).toHaveValue('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(theme).toHaveValue('dark');

  await page.getByLabel('Theme', { exact: true }).selectOption('light');
  await expect(theme).toHaveValue('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(375);

  await main.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/app/account-settings');
  await expect(page).toHaveURL(/\/login/);
});
