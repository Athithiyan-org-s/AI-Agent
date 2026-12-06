import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'ThinkFrame', template: '%s · ThinkFrame' },
  description: 'A unified workspace for AI models, agents, and workflows.',
  applicationName: 'ThinkFrame',
  icons: { icon: { url: '/brand/thinkframe.svg', type: 'image/svg+xml' } },
};

const themeBootstrap = `(()=>{try{const m=localStorage.getItem('ai-platform-theme')||'system';const d=m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';document.documentElement.dataset.themeMode=m;document.documentElement.classList.toggle('dark',d);document.documentElement.classList.toggle('light',!d)}catch(_){}})()`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
