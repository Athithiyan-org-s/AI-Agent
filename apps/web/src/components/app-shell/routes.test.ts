import { describe, expect, it } from 'vitest';
import { getBreadcrumbs, getRouteTitle, isNavigationActive, navigationItems } from './routes';

describe('application route metadata', () => {
  it('uses dashboard as exact root match', () => {
    expect(isNavigationActive('/app', navigationItems[0])).toBe(true);
    expect(isNavigationActive('/app/profile', navigationItems[0])).toBe(false);
  });
  it('marks nested workspace pages active in workspace navigation', () => {
    const workspace = navigationItems.find(item => item.href === '/app/workspaces');
    expect(workspace && isNavigationActive('/app/workspaces/abc/team', workspace)).toBe(true);
  });
  it('maps a dynamic workspace id to a human label', () => {
    expect(getRouteTitle('/app/workspaces/123/settings')).toBe('Workspace settings');
    expect(getBreadcrumbs('/app/workspaces/123/team').map(item => item.label)).toEqual(['Dashboard', 'Workspaces', 'Workspace', 'Team']);
  });
});
