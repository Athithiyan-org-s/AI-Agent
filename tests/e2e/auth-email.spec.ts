import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const appOrigin = 'http://127.0.0.1:3000';
const mailOrigin = 'http://127.0.0.1:55435';
const authOrigins = ['http://127.0.0.1:55433', 'http://localhost:55433'];

type MailSummary = { ID: string; Subject: string; To: { Address: string }[] };

function extractLink(html: string, type: 'signup' | 'recovery') {
  for (const match of html.matchAll(/href=["']([^"']+)["']/gi)) {
    try {
      const url = new URL(match[1].replace(/&amp;|&#38;/g, '&'));
      const destination = new URL(url.searchParams.get('redirect_to') ?? '');
      if (
        authOrigins.includes(url.origin) &&
        url.pathname === '/auth/v1/verify' &&
        url.searchParams.get('type') === type &&
        url.searchParams.get('token') &&
        destination.origin === appOrigin &&
        destination.pathname === '/auth/callback'
      ) {
        return url.toString();
      }
    } catch {
      // Ignore non-verification links; never print email contents or tokens.
    }
  }
  throw new Error('Expected a loopback Auth verification link in Mailpit.');
}

async function emailLink(email: string, subject: string, type: 'signup' | 'recovery') {
  let id: string | undefined;
  await expect.poll(async () => {
    const response = await fetch(mailOrigin + '/api/v1/messages', {
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return false;
    const data: { messages: MailSummary[] } = await response.json();
    id = data.messages.find((message) =>
      message.Subject === subject && message.To.some((to) => to.Address === email),
    )?.ID;
    return Boolean(id);
  }, { timeout: 20000, message: 'Expected local email to arrive' }).toBe(true);
  if (!id) throw new Error('Local email was not found.');
  const response = await fetch(mailOrigin + '/api/v1/message/' + encodeURIComponent(id), {
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Could not read local test email.');
  const message: { HTML: string } = await response.json();
  return extractLink(message.HTML, type);
}

async function followLink(page: Page, link: string) {
  try {
    await page.goto(link);
  } catch {
    throw new Error('Local verification link navigation failed.');
  }
}

async function ready(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('[data-auth-hydrated="true"]')).toBeVisible();
}

async function login(page: Page, email: string, password: string) {
  await ready(page, '/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

// Verification links and passwords belong only to disposable test accounts.
// Never record traces, videos or screenshots containing their values.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test('real local signup confirmation and password recovery through Mailpit', async ({ browser, page }) => {
  test.skip(!process.env.CI && process.env.E2E_EMAIL_AUTH !== '1', 'Requires opt-in disposable Mailpit stack');
  test.setTimeout(120000);
  if (
    process.env.E2E_EMAIL_AUTH !== '1' ||
    !authOrigins.includes(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '') ||
    process.env.NEXT_PUBLIC_APP_URL !== appOrigin
  ) {
    throw new Error('Refusing email acceptance outside the local disposable stack.');
  }
  const email = 'phase04-mail-' + randomUUID() + '@example.test';
  const password = 'Mail-A1!' + randomUUID();
  const newPassword = 'Mail-B2!' + randomUUID();
  await ready(page, '/signup');
  await page.getByLabel('Full name').fill('Phase 04 Mail E2E');
  await page.getByLabel('Email').fill(email);
  await page.locator('input[autocomplete="new-password"]').fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('status')).toHaveText('Registration submitted. Check your inbox for the verification email.');
  const confirmation = await emailLink(email, 'Confirm your email address', 'signup');

  // Keep the signup PKCE verifier in its original browser context.
  const negativeContext = await browser.newContext({ baseURL: appOrigin });
  try {
    const negative = await negativeContext.newPage();
    await login(negative, email, password);
    await expect(negative.getByRole('alert')).toHaveText(/email not confirmed/i);
    await negative.goto('/app');
    await expect(negative).toHaveURL(/\/login\?next=/);
  } finally {
    await negativeContext.close();
  }
  await followLink(page, confirmation);
  await expect(page.getByRole('heading', { name: 'Email verified' })).toBeVisible();
  await page.getByRole('link', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText('Verified email account')).toBeVisible();

  const recoveryContext = await browser.newContext({ baseURL: appOrigin });
  try {
    const recovery = await recoveryContext.newPage();
    await ready(recovery, '/forgot-password');
    await recovery.getByLabel('Email').fill(email);
    await recovery.getByRole('button', { name: 'Send recovery email' }).click();
    await expect(recovery.getByRole('status')).toHaveText('If the account exists, a recovery email has been sent.');
    await followLink(recovery, await emailLink(email, 'Reset your password', 'recovery'));
    await expect(recovery).toHaveURL(/\/reset-password$/);
    await expect(recovery.locator('[data-auth-hydrated="true"]')).toBeVisible();
    await recovery.getByLabel('Password', { exact: true }).fill(newPassword);
    await recovery.getByLabel('Confirm password').fill(newPassword);
    await recovery.getByRole('button', { name: 'Update password' }).click();
    await expect(recovery.getByRole('status')).toHaveText('Password changed successfully.');
  } finally {
    await recoveryContext.close();
  }
  const finalContext = await browser.newContext({ baseURL: appOrigin });
  try {
    const finalPage = await finalContext.newPage();
    await login(finalPage, email, password);
    await expect(finalPage.getByRole('alert')).toHaveText('Invalid login credentials');
    await login(finalPage, email, newPassword);
    await expect(finalPage).toHaveURL(/\/app$/);
    await expect(finalPage.getByText('Verified email account')).toBeVisible();
  } finally {
    await finalContext.close();
  }
});
