import Link from 'next/link';
import { navigationItems } from '@/components/app-shell/routes';

export default async function ModulePlaceholder({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  const route = '/app/' + module;
  const item = navigationItems.find((entry) => entry.href === route);
  const title =
    item?.label ||
    module
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  const description =
    item?.description ||
    'This workspace module is planned for a later implementation phase.';
  const phaseOwner = item?.phaseOwner;

  return (
    <section
      className="placeholder-page"
      aria-labelledby="module-placeholder-title"
    >
      <div className="placeholder-illustration" aria-hidden="true">
        <span>✦</span>
      </div>
      <p className="placeholder-kicker">
        Planned capability{phaseOwner ? ' · ' + phaseOwner : ''}
      </p>
      <h2 id="module-placeholder-title">{title} is not available yet</h2>
      <p>
        {description}. This is an informational placeholder only. It does not
        execute, save, connect, or display simulated records.
      </p>
      <div className="feedback" role="note">
        <strong>Implementation status</strong>
        <p>
          {phaseOwner
            ? 'Owned by ' + phaseOwner + ' in the platform roadmap.'
            : 'This module has not been assigned an implementation phase in the navigation roadmap.'}{' '}
          The page will become interactive after its underlying capability and
          verification work are complete.
        </p>
      </div>
      <div className="placeholder-actions">
        <Link className="button-secondary" href="/app">
          Return to dashboard
        </Link>
        <Link className="button-primary" href="/app/workspaces">
          Manage workspaces
        </Link>
      </div>
    </section>
  );
}
