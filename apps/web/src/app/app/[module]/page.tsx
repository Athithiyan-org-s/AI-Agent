import Link from 'next/link';
import { navigationItems } from '@/components/app-shell/routes';

export default async function ModulePlaceholder({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const route = '/app/' + module;
  const item = navigationItems.find(entry => entry.href === route);
  const title = item?.label || module.replace(/-/g, ' ').replace(/\b\w/g, character => character.toUpperCase());
  const description = item?.description || 'This workspace module is planned for a later implementation phase.';
  return <section className="placeholder-page">
    <div className="placeholder-illustration" aria-hidden="true"><span>✦</span></div>
    <p className="placeholder-kicker">Coming in a future phase</p>
    <h2>{title} is not implemented yet</h2>
    <p>{description}. This page is a navigation placeholder; no simulated functionality or sample records are shown.</p>
    <div className="placeholder-actions"><Link className="button-secondary" href="/app">Return to dashboard</Link><Link className="button-primary" href="/app/workspaces">Manage workspaces</Link></div>
  </section>;
}
