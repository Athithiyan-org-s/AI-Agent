import { describe, expect, it } from 'vitest';
import {
  getBreadcrumbs,
  getRouteTitle,
  isNavigationActive,
  navigationItems,
} from './routes';

describe('application route metadata', () => {
  it('labels foundation routes available and roadmap modules planned', () => {
    expect(
      navigationItems.find((item) => item.href === '/app')?.availability,
    ).toBe('available');
    expect(
      navigationItems.find((item) => item.href === '/app/workspaces')
        ?.availability,
    ).toBe('available');
    expect(
      navigationItems.find((item) => item.href === '/app/profile')
        ?.availability,
    ).toBe('available');
    expect(
      navigationItems.find((item) => item.href === '/app/account-settings')
        ?.availability,
    ).toBe('available');
    expect(
      navigationItems.find((item) => item.href === '/app/agents')?.availability,
    ).toBe('planned');
    expect(
      navigationItems.find((item) => item.href === '/app/workflows')
        ?.availability,
    ).toBe('planned');
    expect(
      navigationItems
        .filter(
          (item) =>
            item.availability === 'planned' && item.href.startsWith('/app/'),
        )
        .every((item) => Boolean(item.phaseOwner)),
    ).toBe(true);
    expect(
      navigationItems.find((item) => item.href === '/app/agents')?.phaseOwner,
    ).toBe('Phase 06');
    expect(
      navigationItems.find((item) => item.href === '/app/agent-teams')
        ?.phaseOwner,
    ).toBe('Phase 07');
    expect(
      navigationItems.find((item) => item.href === '/app/knowledge')
        ?.phaseOwner,
    ).toBe('Phase 08');
    expect(
      navigationItems.find((item) => item.href === '/app/integrations')
        ?.phaseOwner,
    ).toBe('Phase 09');
    expect(
      navigationItems.find((item) => item.href === '/app/workflows')
        ?.phaseOwner,
    ).toBe('Phase 10');
    expect(
      navigationItems.find((item) => item.href === '/app/activity')?.phaseOwner,
    ).toBe('Phase 12');
  });

  it('labels real workspace destinations available and resolves help', () => {
    for (const href of [
      '/app/team',
      '/app/settings',
      '/app/account-settings',
    ]) {
      expect(
        navigationItems.find((item) => item.href === href)?.availability,
      ).toBe('available');
    }
    expect(getRouteTitle('/app/help')).toBe('Help & support');
    expect(getBreadcrumbs('/app/help').at(-1)?.label).toBe('Help & support');
  });

  it('uses dashboard as exact root match', () => {
    expect(isNavigationActive('/app', navigationItems[0])).toBe(true);
    expect(isNavigationActive('/app/profile', navigationItems[0])).toBe(false);
  });
  it('does not mark workspace management active for nested routes', () => {
    const workspace = navigationItems.find(
      (item) => item.href === '/app/workspaces',
    );
    expect(
      workspace && isNavigationActive('/app/workspaces/abc/team', workspace),
    ).toBe(false);
  });
  it('activates team and workspace settings for their nested workspace routes', () => {
    const team = navigationItems.find((item) => item.href === '/app/team');
    const settings = navigationItems.find(
      (item) => item.href === '/app/settings',
    );
    const workspaces = navigationItems.find(
      (item) => item.href === '/app/workspaces',
    );
    expect(team && isNavigationActive('/app/workspaces/abc/team', team)).toBe(
      true,
    );
    expect(
      settings && isNavigationActive('/app/workspaces/abc/settings', settings),
    ).toBe(true);
    expect(
      workspaces && isNavigationActive('/app/workspaces/abc/team', workspaces),
    ).toBe(false);
  });

  it('maps a dynamic workspace id to a human label', () => {
    expect(getRouteTitle('/app/workspaces/123/settings')).toBe(
      'Workspace settings',
    );
    expect(
      getBreadcrumbs('/app/workspaces/123/team').map((item) => item.label),
    ).toEqual(['Dashboard', 'Workspaces', 'Workspace', 'Team']);
  });
});
