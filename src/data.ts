import type { CoverPattern, StampType, Theme, ThemeCategory } from './types';

export const themes: Theme[] = [
  // --- Classic / warm ---
  {
    id: 'classic',
    name: 'Classic Linen',
    intent: 'Personal reflections',
    accent: '#8f5d2a',
    accentSoft: '#c9945a',
    style: 'duotone',
    pattern: 'none',
    category: 'classic',
    textColor: 'light',
  },
  {
    id: 'love',
    name: 'Rose Letters',
    intent: 'Love diary',
    accent: '#c13f6f',
    accentSoft: '#f2a6c1',
    style: 'gradient',
    pattern: 'waves',
    category: 'pastel',
    textColor: 'light',
  },
  {
    id: 'office',
    name: 'Executive Slate',
    intent: 'Office notes',
    accent: '#3f6b83',
    accentSoft: '#7fa8bd',
    style: 'gradient',
    pattern: 'grid',
    category: 'minimal',
    textColor: 'light',
  },
  {
    id: 'travel',
    name: 'Atlas Fieldbook',
    intent: 'Travel memories',
    accent: '#24866f',
    accentSoft: '#6fbfa8',
    style: 'duotone',
    pattern: 'topo',
    category: 'nature',
    textColor: 'light',
  },
  {
    id: 'night',
    name: 'Midnight Archive',
    intent: 'Private thoughts',
    accent: '#6651b8',
    accentSoft: '#2c2350',
    style: 'gradient',
    pattern: 'dots',
    category: 'dark',
    textColor: 'light',
  },

  // --- Modern additions ---
  {
    id: 'sunset',
    name: 'Sunset Ledger',
    intent: 'Gratitude & warmth',
    accent: '#f2784b',
    accentSoft: '#f7b955',
    style: 'gradient',
    pattern: 'none',
    category: 'bold',
    textColor: 'light',
  },
  {
    id: 'sage',
    name: 'Sage Almanac',
    intent: 'Calm & mindfulness',
    accent: '#7c9070',
    accentSoft: '#c3d4b5',
    style: 'duotone',
    pattern: 'plus',
    category: 'nature',
    textColor: 'dark',
  },
  {
    id: 'blush',
    name: 'Blush Paper',
    intent: 'Soft daily notes',
    accent: '#eec9d2',
    accentSoft: '#f8e4e8',
    style: 'solid',
    pattern: 'none',
    category: 'pastel',
    textColor: 'dark',
  },
  {
    id: 'ink',
    name: 'Ink & Onyx',
    intent: 'Serious & focused',
    accent: '#1c1c1e',
    accentSoft: '#3a3a3d',
    style: 'gradient',
    pattern: 'diagonal',
    category: 'dark',
    textColor: 'light',
  },
  {
    id: 'citrus',
    name: 'Citrus Field Notes',
    intent: 'Energy & momentum',
    accent: '#e2b93b',
    accentSoft: '#f0d878',
    style: 'gradient',
    pattern: 'grid',
    category: 'bold',
    textColor: 'dark',
  },
  {
    id: 'lagoon',
    name: 'Lagoon Notebook',
    intent: 'Dreams & imagination',
    accent: '#1f8fa3',
    accentSoft: '#7bd9e0',
    style: 'gradient',
    pattern: 'waves',
    category: 'bold',
    textColor: 'light',
  },
  {
    id: 'stone',
    name: 'Stone Minimal',
    intent: 'Clarity & simplicity',
    accent: '#78716c',
    accentSoft: '#d6d3d1',
    style: 'solid',
    pattern: 'none',
    category: 'minimal',
    textColor: 'light',
  },
  {
    id: 'plum',
    name: 'Plum Nocturne',
    intent: 'Late-night pages',
    accent: '#5b2a5e',
    accentSoft: '#9a5aa0',
    style: 'gradient',
    pattern: 'dots',
    category: 'dark',
    textColor: 'light',
  },
];

export const themeCategories: { id: ThemeCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All covers' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'bold', label: 'Bold' },
  { id: 'pastel', label: 'Pastel' },
  { id: 'dark', label: 'Dark' },
  { id: 'nature', label: 'Nature' },
  { id: 'classic', label: 'Classic' },
];

// --- Favorites: user preference, stored locally, independent of the theme catalog ---
const FAVORITES_KEY = 'mindcache:favorite-themes';

export function getFavoriteThemeIds(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteThemeId(id: string): string[] {
  const current = getFavoriteThemeIds();
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // localStorage unavailable — favorites simply won't persist this session
  }
  return next;
}

// --- Cover rendering helpers ---
// Builds a CSS background for a theme's cover, used by any component rendering a diary spine.
export function coverBackground(theme: Theme): string {
  switch (theme.style) {
    case 'gradient':
      return `linear-gradient(155deg, ${theme.accent} 0%, ${theme.accentSoft ?? theme.accent} 100%)`;
    case 'duotone':
      return `linear-gradient(180deg, ${theme.accent} 0%, ${theme.accent} 55%, ${theme.accentSoft ?? theme.accent} 100%)`;
    case 'solid':
      return theme.accent;
    case 'pattern':
    default:
      return theme.accent;
  }
}

// Returns an inline SVG data-URI pattern overlay to layer on top of the cover background.
export function coverPatternOverlay(pattern: CoverPattern = 'none', tint = 'rgba(255,255,255,0.16)'): string {
  const encodedTint = encodeURIComponent(tint);
  switch (pattern) {
    case 'dots':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18'%3E%3Ccircle cx='2' cy='2' r='1.4' fill='${encodedTint}'/%3E%3C/svg%3E")`;
    case 'grid':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M22 0H0V22' stroke='${encodedTint}' fill='none' stroke-width='1'/%3E%3C/svg%3E")`;
    case 'waves':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='16'%3E%3Cpath d='M0 8 Q10 0 20 8 T40 8' stroke='${encodedTint}' fill='none' stroke-width='1.4'/%3E%3C/svg%3E")`;
    case 'topo':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Ccircle cx='30' cy='30' r='24' stroke='${encodedTint}' fill='none' stroke-width='1'/%3E%3Ccircle cx='30' cy='30' r='14' stroke='${encodedTint}' fill='none' stroke-width='1'/%3E%3C/svg%3E")`;
    case 'plus':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cpath d='M12 7v10M7 12h10' stroke='${encodedTint}' stroke-width='1.4'/%3E%3C/svg%3E")`;
    case 'diagonal':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Cpath d='M0 16L16 0' stroke='${encodedTint}' stroke-width='1'/%3E%3C/svg%3E")`;
    case 'none':
    default:
      return 'none';
  }
}

export const stampLabels: Record<StampType, string> = {
  sealed: 'Sealed',
  remembered: 'Remembered',
  private: 'Private',
  approved: 'Approved',
  dream: 'Dream',
};

export const todayKey = () => new Date().toISOString().slice(0, 10);

export const shiftDate = (date: string, amount: number) => {
  const next = new Date(`${date}T12:00:00`);
  next.setDate(next.getDate() + amount);
  return next.toISOString().slice(0, 10);
};

export const prettyDate = (date: string) =>
  new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T12:00:00`));