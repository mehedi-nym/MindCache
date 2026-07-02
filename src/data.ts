import type { StampType, Theme } from './types';

export const themes: Theme[] = [
  {
    id: 'classic',
    name: 'Classic Linen',
    intent: 'Personal reflections',
    accent: '#8f5d2a',
    coverClass: 'cover-classic',
    pageClass: 'page-classic',
  },
  {
    id: 'love',
    name: 'Rose Letters',
    intent: 'Love diary',
    accent: '#c13f6f',
    coverClass: 'cover-love',
    pageClass: 'page-love',
  },
  {
    id: 'office',
    name: 'Executive Slate',
    intent: 'Office notes',
    accent: '#3f6b83',
    coverClass: 'cover-office',
    pageClass: 'page-office',
  },
  {
    id: 'travel',
    name: 'Atlas Fieldbook',
    intent: 'Travel memories',
    accent: '#24866f',
    coverClass: 'cover-travel',
    pageClass: 'page-travel',
  },
  {
    id: 'night',
    name: 'Midnight Archive',
    intent: 'Private thoughts',
    accent: '#6651b8',
    coverClass: 'cover-night',
    pageClass: 'page-night',
  },
];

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
