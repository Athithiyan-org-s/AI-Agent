import Link from 'next/link';
import { brand } from '@/lib/brand';

export function BrandLink({ workspace = false }: { workspace?: boolean }) {
  return (
    <Link
      href={workspace ? '/app' : '/'}
      className="brand"
      aria-label={`${brand.name} ${workspace ? 'dashboard' : 'home'}`}
    >
      <span
        className={workspace ? 'brand-mark' : 'logo-mark'}
        aria-hidden="true"
      />
      <span className={workspace ? 'brand-name' : undefined}>
        {brand.name}
      </span>
    </Link>
  );
}
