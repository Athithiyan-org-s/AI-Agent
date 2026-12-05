import type { Config } from 'tailwindcss';
const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        muted: 'hsl(var(--muted))',
        border: 'hsl(var(--border))',
        primary: 'hsl(var(--primary))',
        accent: 'hsl(var(--accent))',
      },
      borderRadius: { xl: 'var(--radius)' },
      boxShadow: { soft: '0 18px 50px -24px rgb(15 23 42 / 0.25)' },
    },
  },
  plugins: [],
};
export default config;
