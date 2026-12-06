import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { AppShell } from './app-shell';
import AccountSettings from '@/app/app/account-settings/page';

const { push, pathname } = vi.hoisted(() => ({
  push: vi.fn(),
  pathname: { current: '/app' },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => pathname.current,
  useRouter: () => ({ push, refresh: vi.fn() }),
}));

describe('authenticated application shell', () => {
  beforeEach(() => {
    push.mockClear();
    pathname.current = '/app';
    localStorage.clear();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as unknown as typeof window.matchMedia;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url) =>
        Promise.resolve({
          ok: true,
          json: async () =>
            url === '/api/workspaces'
              ? {
                  workspaces: [
                    {
                      workspace_id: 'w-1',
                      role: 'owner',
                      workspaces: { name: 'Personal', kind: 'personal' },
                    },
                  ],
                }
              : { activeWorkspaceId: 'w-1' },
        }),
      ),
    );
  });

  it('provides a keyboard skip link to the main content', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skip.getAttribute('href')).toBe('#main-content');
    expect(screen.getByRole('main').id).toBe('main-content');
  });

  it('renders navigation and page content', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Protected content</p>
      </AppShell>,
    );
    expect(
      screen.getByRole('navigation', { name: 'Application navigation' }),
    ).toBeTruthy();
    const brand = screen.getByRole('link', { name: 'ThinkFrame dashboard' });
    expect(brand).toHaveAttribute('href', '/app');
    expect(brand).toHaveTextContent('ThinkFrame');
    expect(brand.querySelector('.brand-mark')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(screen.getByText('Protected content')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeTruthy();
    expect(screen.getAllByText('Planned').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Active workspace')).toBeTruthy();
  });

  it('supports collapsing and expanding the desktop sidebar', () => {
    const { container } = render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect((container.firstChild as HTMLElement).className).toContain(
      'sidebar-collapsed',
    );
    expect(screen.getByRole('link', { name: 'Agents Planned' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect((container.firstChild as HTMLElement).className).not.toContain(
      'sidebar-collapsed',
    );
  });

  it('persists the desktop sidebar preference and restores it on remount', () => {
    const { unmount } = render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(localStorage.getItem('ai-platform-sidebar-collapsed')).toBe('true');
    unmount();
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(localStorage.getItem('ai-platform-sidebar-collapsed')).toBe('false');
  });

  it('opens the mobile navigation drawer, focuses close, and restores trigger on Escape', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    const trigger = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(trigger);
    expect(
      screen.getByRole('dialog', { name: 'Application navigation' }),
    ).toBeTruthy();
    const drawer = screen.getByRole('dialog', {
      name: 'Application navigation',
    });
    expect(
      within(drawer).getByRole('link', { name: 'ThinkFrame dashboard' }),
    ).toHaveAttribute('href', '/app');
    const close = screen.getByRole('button', { name: 'Close navigation' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Application navigation' }),
    ).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps navigation links explicitly named for assistive technology', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    const agents = screen.getByRole('link', { name: 'Agents Planned' });
    expect(agents.getAttribute('aria-label')).toBe('Agents Planned');
    expect(agents.getAttribute('title')).toBe('Agents · Planned');
    expect(agents.textContent).toContain('Agents Planned');
  });

  it('includes visible labels in the accessible control names', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    expect(
      screen.getByRole('link', { name: 'AI Workspace dashboard' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Search ⌘ K — Open command palette' }),
    ).toBeTruthy();
    const account = screen.getByRole('button', {
      name: 'Open account menu: DE demo@example.test',
    });
    expect(account.textContent).toContain('DE demo@example.test');
  });

  it('keeps all topbar actions present for narrow responsive layouts', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    expect(
      screen.getByRole('button', { name: 'Open navigation' }),
    ).toBeTruthy();
    expect(screen.getByLabelText('Active workspace')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Open command palette/ }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy();
    expect(screen.getByLabelText('Theme')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Open account menu/ }),
    ).toBeTruthy();
  });

  it('moves focus to main content after pathname changes', async () => {
    const { rerender } = render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    const main = screen.getByRole('main');
    pathname.current = '/app/profile';
    rerender(
      <AppShell userEmail="demo@example.test">
        <p>Profile content</p>
      </AppShell>,
    );
    await waitFor(() => expect(document.activeElement).toBe(main));
  });

  it('marks the dashboard route as current', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    expect(
      screen
        .getByRole('link', { name: 'Dashboard' })
        .getAttribute('aria-current'),
    ).toBe('page');
  });

  it('opens and filters the command palette using keyboard shortcut', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(
      screen.getByRole('dialog', { name: 'Search commands' }),
    ).toBeTruthy();
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Search commands' }),
      { target: { value: 'Profile' } },
    );
    expect(screen.getByRole('option', { name: /Go to Profile/ })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /Go to Agents/ })).toBeNull();
  });

  it('restores focus to the command palette trigger when Escape closes it', async () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    const trigger = screen.getByRole('button', {
      name: /Open command palette/,
    });
    fireEvent.click(trigger);
    const search = screen.getByRole('combobox', { name: 'Search commands' });
    await waitFor(() => expect(document.activeElement).toBe(search));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Search commands' }),
    ).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('activates a filtered command with Enter', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    fireEvent.change(
      screen.getByRole('combobox', { name: 'Search commands' }),
      { target: { value: 'Workspaces' } },
    );
    fireEvent.keyDown(
      screen.getByRole('combobox', { name: 'Search commands' }),
      { key: 'Enter' },
    );
    expect(push).toHaveBeenCalledWith('/app/workspaces');
  });

  it('makes the background app shell inert while the command palette is open', () => {
    const { container } = render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Open command palette/ }),
    );
    const sidebar = container.querySelector('.app-sidebar') as HTMLElement;
    const main = container.querySelector('.app-main') as HTMLElement;
    expect(sidebar.hasAttribute('inert')).toBe(true);
    expect(main.hasAttribute('inert')).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(sidebar.hasAttribute('inert')).toBe(false);
    expect(main.hasAttribute('inert')).toBe(false);
  });

  it('wraps tab focus around the command palette controls', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Open command palette/ }),
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    const closeButton = screen.getByRole('button', {
      name: 'Close command palette',
    });
    closeButton.focus();
    fireEvent.keyDown(closeButton, { key: 'Tab' });
    expect(document.activeElement).toBe(input);
    input.focus();
    fireEvent.keyDown(input, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(closeButton);
  });

  it('announces command search result counts and selection changes', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Open command palette/ }),
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('commands available');
    fireEvent.change(input, { target: { value: 'Profile' } });
    expect(status.textContent).toContain('1 command available');
    expect(status.textContent).toContain('Selected Go to Profile');
  });

  it('supports Home and End to move command selection', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Open command palette/ }),
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    fireEvent.keyDown(input, { key: 'End' });
    expect(input.getAttribute('aria-activedescendant')).toBeTruthy();
    const endId = input.getAttribute('aria-activedescendant');
    expect(document.getElementById(endId!)?.getAttribute('aria-selected')).toBe(
      'true',
    );
    fireEvent.keyDown(input, { key: 'Home' });
    const startId = input.getAttribute('aria-activedescendant');
    expect(
      document.getElementById(startId!)?.getAttribute('aria-selected'),
    ).toBe('true');
    expect(startId).not.toBe(endId);
  });

  it('clears the active descendant when search has no results', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Open command palette/ }),
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    fireEvent.change(input, { target: { value: 'nothing-matches-this' } });
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(
      'No matching commands.',
    );
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(push).not.toHaveBeenCalled();
  });

  it('focuses the notification close control when the popover opens and restores trigger on close', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    const trigger = screen.getByRole('button', { name: 'Notifications' });
    fireEvent.click(trigger);
    const close = screen.getByRole('button', { name: 'Close notifications' });
    expect(screen.getByRole('status')).toHaveTextContent(
      "Notifications aren't available yet",
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Notification delivery is not connected',
    );
    expect(document.activeElement).toBe(close);
    fireEvent.click(close);
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('locks body scrolling while the mobile drawer is open and restores it after close', () => {
    document.body.style.overflow = 'auto';
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Close navigation' }));
    expect(document.body.style.overflow).toBe('auto');
  });

  it('traps focus at both ends of the mobile drawer navigation', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    const drawer = screen.getByRole('dialog', {
      name: 'Application navigation',
    });
    const focusables = drawer.querySelectorAll(
      'a[href],button:not([disabled])',
    );
    const first = focusables[0] as HTMLElement;
    const last = focusables[focusables.length - 1] as HTMLElement;
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    first.focus();
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('dismisses notifications when pointer interaction occurs outside the popover', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull();
  });

  it('dismisses the account menu on outside pointer interaction without stealing focus', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Open account menu/ }));
    expect(screen.getByRole('menu', { name: 'Account menu' })).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu', { name: 'Account menu' })).toBeNull();
  });

  it('keeps account and notifications popovers mutually exclusive', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    fireEvent.click(screen.getByRole('button', { name: /Open account menu/ }));
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull();
    expect(screen.getByRole('menu', { name: 'Account menu' })).toBeTruthy();
  });

  it('wraps command palette selection with arrow keys', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Open command palette/ }),
    );
    const input = screen.getByRole('combobox', { name: 'Search commands' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    const options = screen
      .getByRole('listbox', { name: 'Commands' })
      .querySelectorAll('[role="option"]');
    expect(options[options.length - 1].getAttribute('aria-selected')).toBe(
      'true',
    );
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(options[0].getAttribute('aria-selected')).toBe('true');
  });

  it('renders real account controls and synchronizes appearance with the shell', () => {
    pathname.current = '/app/account-settings';
    render(
      <AppShell userEmail="demo@example.test">
        <AccountSettings />
      </AppShell>,
    );
    const main = within(screen.getByRole('main'));
    expect(
      main.getByRole('heading', { name: 'Manage your account' }),
    ).toBeVisible();
    expect(main.getByText('demo@example.test')).toBeVisible();
    expect(main.getByText('Verified email')).toBeVisible();
    expect(main.getByRole('link', { name: 'Edit profile' })).toHaveAttribute(
      'href',
      '/app/profile',
    );
    expect(
      main.getByRole('link', { name: 'Request a password reset' }),
    ).toHaveAttribute('href', '/forgot-password');
    expect(
      main.getByRole('link', { name: 'Manage workspaces' }),
    ).toHaveAttribute('href', '/app/workspaces');
    const form = main.getByRole('button', { name: 'Sign out' }).closest('form');
    expect(form).toHaveAttribute('action', '/auth/signout');
    expect(form).toHaveAttribute('method', 'post');

    fireEvent.change(main.getByLabelText('Appearance theme'), {
      target: { value: 'dark' },
    });
    expect(screen.getByLabelText('Theme')).toHaveValue('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('ai-platform-theme')).toBe('dark');

    fireEvent.change(screen.getByLabelText('Theme'), {
      target: { value: 'light' },
    });
    expect(main.getByLabelText('Appearance theme')).toHaveValue('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('theme preference is selectable and persisted', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.change(screen.getByLabelText('Theme'), {
      target: { value: 'dark' },
    });
    expect(localStorage.getItem('ai-platform-theme')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('focuses the first account-menu item and restores the trigger on Escape', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    const trigger = screen.getByRole('button', { name: /Open account menu/ });
    fireEvent.click(trigger);
    const firstItem = screen.getByRole('menuitem', { name: /Profile/ });
    expect(document.activeElement).toBe(firstItem);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: 'Account menu' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('user menu contains profile and server sign-out entry point', () => {
    render(
      <AppShell userEmail="demo@example.test">
        <p>Content</p>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Open account menu/ }));
    expect(screen.getByRole('menuitem', { name: /Profile/ })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /Sign out/ })).toBeTruthy();
    expect(document.querySelector('form[action="/auth/signout"]')).toBeTruthy();
  });
});
