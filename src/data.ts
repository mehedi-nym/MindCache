import type { CoverPattern, StampType, Theme, ThemeCategory } from './types';

export const themes: Theme[] = [
  // --- Classic / warm ---
  {
    id: 'classic',
    name: 'My days',
    intent: 'Everyday thoughts',
    accent: '#667457',
    accentSoft: '#b5b99a',
    style: 'duotone',
    pattern: 'checks',
    category: 'classic',
    textColor: 'light',
  },
  {
    id: 'love',
    name: 'Love notes',
    intent: 'For someone you love',
    accent: '#914b5a',
    accentSoft: '#d59a9e',
    style: 'gradient',
    pattern: 'flowers',
    category: 'pastel',
    textColor: 'light',
  },
  {
    id: 'office',
    name: 'Work stuff',
    intent: 'Work and little reminders',
    accent: '#566a73',
    accentSoft: '#aab8b3',
    style: 'gradient',
    pattern: 'grid',
    category: 'minimal',
    textColor: 'light',
  },
  {
    id: 'travel',
    name: "Places I've been",
    intent: 'Trips and weekends away',
    accent: '#537765',
    accentSoft: '#a8b99a',
    style: 'duotone',
    pattern: 'topo',
    category: 'nature',
    textColor: 'light',
  },
  {
    id: 'night',
    name: "Can't sleep",
    intent: 'Thoughts after dark',
    accent: '#34415a',
    accentSoft: '#778094',
    style: 'gradient',
    pattern: 'stars',
    category: 'dark',
    textColor: 'light',
  },

  // --- Modern additions ---
  {
    id: 'sunset',
    name: 'Good things',
    intent: 'Little things worth keeping',
    accent: '#aa5d43',
    accentSoft: '#d69a5d',
    style: 'gradient',
    pattern: 'sun',
    category: 'bold',
    textColor: 'light',
  },
  {
    id: 'sage',
    name: 'A slower day',
    intent: 'A little room to breathe',
    accent: '#68785e',
    accentSoft: '#bbc2a5',
    style: 'duotone',
    pattern: 'botanical',
    category: 'nature',
    textColor: 'dark',
  },
  {
    id: 'blush',
    name: 'Just for me',
    intent: 'Notes to yourself',
    accent: '#eec9d2',
    accentSoft: '#f8e4e8',
    style: 'solid',
    pattern: 'speckles',
    category: 'pastel',
    textColor: 'dark',
  },
  {
    id: 'ink',
    name: 'The hard bits',
    intent: 'When you need to get it out',
    accent: '#1c1c1e',
    accentSoft: '#3a3a3d',
    style: 'gradient',
    pattern: 'diagonal',
    category: 'dark',
    textColor: 'light',
  },
  {
    id: 'citrus',
    name: 'Fresh start',
    intent: 'Plans and new ideas',
    accent: '#e2b93b',
    accentSoft: '#f0d878',
    style: 'gradient',
    pattern: 'plus',
    category: 'bold',
    textColor: 'dark',
  },
  {
    id: 'lagoon',
    name: 'Silly ideas',
    intent: 'Dreams, plans, and what-ifs',
    accent: '#1f8fa3',
    accentSoft: '#7bd9e0',
    style: 'gradient',
    pattern: 'waves',
    category: 'bold',
    textColor: 'light',
  },
  {
    id: 'stone',
    name: 'Little notes',
    intent: 'A place for anything',
    accent: '#78716c',
    accentSoft: '#d6d3d1',
    style: 'solid',
    pattern: 'dots',
    category: 'minimal',
    textColor: 'light',
  },
  {
    id: 'plum',
    name: 'One more thing',
    intent: 'Things you remember at night',
    accent: '#5b2a5e',
    accentSoft: '#9a5aa0',
    style: 'gradient',
    pattern: 'none',
    category: 'dark',
    textColor: 'light',
  },
];

export const themeCategories: { id: ThemeCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All covers' },
  { id: 'minimal', label: 'Simple' },
  { id: 'bold', label: 'Bright' },
  { id: 'pastel', label: 'Soft colors' },
  { id: 'dark', label: 'Dark colors' },
  { id: 'nature', label: 'Nature' },
  { id: 'classic', label: 'Plain' },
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
    case 'botanical':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='52' height='52'%3E%3Cpath d='M8 42Q22 24 42 8M17 32Q8 26 9 18Q18 20 20 28M26 23Q24 13 31 8Q36 17 30 24M18 33Q26 31 30 37Q23 43 17 37' fill='none' stroke='${encodedTint}' stroke-width='1.3'/%3E%3C/svg%3E")`;
    case 'stars':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Cpath d='M12 9v8m-4-4h8m18 17v7m-3.5-3.5h7M31 8l1.5 3.5L36 13l-3.5 1.5L31 18l-1.5-3.5L26 13l3.5-1.5z' fill='none' stroke='${encodedTint}' stroke-width='1.2'/%3E%3C/svg%3E")`;
    case 'checks':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cpath d='M0 0h12v12H0zm12 12h12v12H12z' fill='none' stroke='${encodedTint}' stroke-width='1'/%3E%3C/svg%3E")`;
    case 'flowers':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Cg fill='none' stroke='${encodedTint}' stroke-width='1.2'%3E%3Ccircle cx='24' cy='24' r='3'/%3E%3Cellipse cx='24' cy='18' rx='3' ry='5'/%3E%3Cellipse cx='24' cy='30' rx='3' ry='5'/%3E%3Cellipse cx='18' cy='24' rx='5' ry='3'/%3E%3Cellipse cx='30' cy='24' rx='5' ry='3'/%3E%3C/g%3E%3C/svg%3E")`;
    case 'sun':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56'%3E%3Ccircle cx='28' cy='28' r='9' fill='none' stroke='${encodedTint}' stroke-width='1.2'/%3E%3Ccircle cx='28' cy='28' r='20' fill='none' stroke='${encodedTint}' stroke-width='1' stroke-dasharray='1 5'/%3E%3C/svg%3E")`;
    case 'speckles':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='42' height='42'%3E%3Ccircle cx='8' cy='9' r='1.2' fill='${encodedTint}'/%3E%3Ccircle cx='30' cy='12' r='1' fill='${encodedTint}'/%3E%3Ccircle cx='20' cy='31' r='1.4' fill='${encodedTint}'/%3E%3Ccircle cx='37' cy='36' r='0.8' fill='${encodedTint}'/%3E%3C/svg%3E")`;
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
