'use client';
import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('system');
  useEffect(() => {
    const saved = localStorage.getItem('ai-platform-theme');
    const initial: Theme =
      saved === 'light' || saved === 'dark' || saved === 'system'
        ? saved
        : 'system';
    setTheme(initial);
    apply(initial);
  }, []);
  function apply(mode: Theme) {
    const dark =
      mode === 'dark' ||
      (mode === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.themeMode = mode;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('light', !dark);
    localStorage.setItem('ai-platform-theme', mode);
    setTheme(mode);
  }
  return (
    <label className="theme-select-label">
      <select
        aria-label="Theme preference"
        value={theme}
        onChange={(event) => apply(event.target.value as Theme)}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
