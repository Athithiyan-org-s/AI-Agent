import Link from 'next/link';

export function BrandLink({ workspace = false }: { workspace?: boolean }) {
  return (
    <Link
      href={workspace ? '/app' : '/'}
      className="brand"
      aria-label={workspace ? 'ThinkFrame dashboard' : 'ThinkFrame home'}
    >
      <span
        className={workspace ? 'brand-mark' : 'logo-mark'}
        aria-hidden="true"
      />
      <span className={workspace ? 'brand-name' : undefined}>ThinkFrame</span>
    </Link>
  );
}
