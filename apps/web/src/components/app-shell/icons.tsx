import type { SVGProps } from 'react';

export type ShellIconName =
  | 'sparkles'
  | 'home'
  | 'message'
  | 'layers'
  | 'scale'
  | 'bot'
  | 'users'
  | 'workflow'
  | 'book'
  | 'file'
  | 'search'
  | 'code'
  | 'check'
  | 'plug'
  | 'activity'
  | 'building'
  | 'settings'
  | 'user'
  | 'menu'
  | 'chevron'
  | 'chevron-down'
  | 'close'
  | 'command'
  | 'bell'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'panel'
  | 'arrow'
  | 'plus'
  | 'help'
  | 'shield';

const paths: Record<ShellIconName, string> = {
  sparkles:
    'M12 3l1.4 5.6L19 10l-5.6 1.4L12 17l-1.4-5.6L5 10l5.6-1.4L12 3z M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15z',
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6h-6v6H3z',
  message: 'M4 5h16v12H8l-4 4V5z',
  layers: 'm12 3 9 5-9 5-9-5 9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  scale: 'M12 3v18 M5 7h14 M5 7l-3 6h6L5 7z M19 7l-3 6h6l-3-6z M7 21h10',
  bot: 'M12 3v3 M8 10h.01 M16 10h.01 M5 7h14v12H5z M8 15h8 M3 11v4 M21 11v4',
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  workflow: 'M6 3v6 M18 15v6 M3 9h6 M15 15h6 M6 9a3 3 0 1 0 0 6h12',
  book: 'M4 4h16v16H4z M8 4v16 M12 8h5 M12 12h5 M12 16h3',
  file: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h6 M9 16h6',
  search: 'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z M16 16l5 5',
  code: 'm8 7-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
  check: 'M5 12l4 4L19 6',
  plug: 'M8 3v5 M16 3v5 M6 8h12v3a6 6 0 0 1-6 6v4 M9 21h6',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  building:
    'M4 21V4h16v17 M8 8h2 M14 8h2 M8 12h2 M14 12h2 M8 16h2 M14 16h2 M10 21v-3h4v3',
  settings:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M4 12H2 M22 12h-2 M12 4V2 M12 22v-2 M5.6 5.6 4.2 4.2 M19.8 19.8l-1.4-1.4 M18.4 5.6l1.4-1.4 M4.2 19.8l1.4-1.4',
  user: 'M20 21a8 8 0 0 0-16 0 M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  chevron: 'm9 18 6-6-6-6',
  'chevron-down': 'm6 9 6 6 6-6',
  close: 'M6 6l12 12 M18 6 6 18',
  command:
    'M9 9V5a2 2 0 1 0-2 2h10a2 2 0 1 0-2-2v14a2 2 0 1 0 2-2H7a2 2 0 1 0 2 2V9z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  sun: 'M12 4V2 M12 22v-2 M4.93 4.93 3.5 3.5 M20.5 20.5l-1.43-1.43 M2 12h2 M20 12h2 M4.93 19.07 3.5 20.5 M20.5 3.5l-1.43 1.43 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  monitor: 'M3 4h18v13H3z M8 21h8 M12 17v4',
  panel: 'M4 4h16v16H4z M9 4v16',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  plus: 'M12 5v14 M5 12h14',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.7 1.4-1.7 2.7 M12 17h.01',
  shield: 'M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4',
};

export function ShellIcon({
  name,
  size = 18,
  ...props
}: SVGProps<SVGSVGElement> & { name: ShellIconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}
