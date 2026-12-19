'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export interface ThemeToggleProps {
  isDark?: boolean;
  onToggle?: () => void;
}

export function ThemeToggle({ isDark: propIsDark, onToggle: propOnToggle }: ThemeToggleProps) {
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setMounted(true);
    const hasDarkClass = document.documentElement.classList.contains('dark');
    setIsDark(hasDarkClass);
  }, []);

  // Jika parent meneruskan prop, gunakan prop tersebut
  useEffect(() => {
    if (propIsDark !== undefined) {
      setIsDark(propIsDark);
    }
  }, [propIsDark]);

  const handleToggle = () => {
    if (propOnToggle) {
      propOnToggle();
    } else {
      const newDark = !isDark;
      setIsDark(newDark);
      if (newDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('kesempatankita_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('kesempatankita_theme', 'light');
      }
    }
  };

  if (!mounted) {
    return (
      <div className="w-24 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
    );
  }

  return (
    <button
      onClick={handleToggle}
      type="button"
      className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold transition-all"
      title="Ganti Mode Tampilan"
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-amber-400" />
          <span>Terang</span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-slate-600" />
          <span>Gelap</span>
        </>
      )}
    </button>
  );
}

export default ThemeToggle;