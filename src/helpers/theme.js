import { useEffect, useState } from 'react';

export function getStoredTheme() {
  try {
    const value = localStorage.getItem('finanza_theme');
    return value === 'light' ? 'light' : 'dark';
  } catch (e) {
    return 'dark';
  }
}

export function applyTheme(theme) {
  const normalized = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', normalized);
  try {
    localStorage.setItem('finanza_theme', normalized);
  } catch (e) {
    // ignore storage errors
  }
  return normalized;
}

export function useThemeMode() {
  const [mode, setMode] = useState(() => (
    typeof document !== 'undefined'
      ? (document.documentElement.getAttribute('data-theme') || getStoredTheme())
      : 'dark'
  ));

  useEffect(() => {
    const read = () => setMode(document.documentElement.getAttribute('data-theme') || 'dark');
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    read();
    return () => observer.disconnect();
  }, []);

  return mode === 'light' ? 'light' : 'dark';
}

/** Palette for Chart.js charts that follows the active theme. */
export function getChartTheme(mode) {
  const light = mode === 'light';
  return {
    income: light ? '#65A30D' : '#A3E635',
    expense: light ? '#E11D48' : '#FB7185',
    leftover: light ? '#2563EB' : '#3B82F6',
    legend: light ? '#334155' : '#E2E8F0',
    ticks: light ? '#64748B' : '#94A3B8',
    grid: light ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.10)',
    pieBorder: light ? '#FFFFFF' : '#0F172A',
    track: light ? '#E2E8F0' : '#1E293B',
  };
}
