import { expect, test } from '@playwright/test';

test.describe('Phase 04 authentication browser smoke tests', () => {
  test('signup page exposes the account identity and confirmation fields', async ({ page }) => {
    await page.goto('/signup');

    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await expect(page.getByLabel('Full name')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.locator('input[autocomplete="new-password"]')).toBeVisible();
    await expect(page.getByLabel('Confirm password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  test('password recovery page exposes a recovery request without sending email', async ({ page }) => {
    await page.goto('/forgot-password');

    await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send recovery email' })).toBeVisible();
    await expect(page.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
  });

  test('invitation recipient keeps the token in the sign-in continuation', async ({ page }) => {
    const token = 'synthetic-invitation-token-for-browser-smoke-test-1234567890';
    await page.goto(`/invite/accept?token=${token}`);

    await expect(page.getByRole('heading', { name: 'Workspace invitation' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Sign in to continue with this invitation' }),
    ).toHaveAttribute(
      'href',
      `/login?next=${encodeURIComponent(`/invite/accept?token=${token}`)}`,
    );
    await expect(page.getByRole('button', { name: 'Accept invitation' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Decline invitation' })).toBeEnabled();
  });

  test('invitation actions are disabled when no token is supplied', async ({ page }) => {
    await page.goto('/invite/accept');

    await expect(page.getByRole('button', { name: 'Accept invitation' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Decline invitation' })).toBeDisabled();
  });
});

test('protected application routes redirect unauthenticated visitors to sign in', async ({ page }) => {
  await page.goto('/app');
  await expect(page).toHaveURL(/\\/login/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('protected application routes redirect unauthenticated visitors to sign in', async ({ page }) => {
  await page.goto('/app');
  await expect(page).toHaveURL(/login/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});
