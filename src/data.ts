import type { StampType, Theme } from './types';

export const themes: Theme[] = [
  {
    id: 'classic',
    name: 'Classic Linen',
    intent: 'Personal reflections',
    accent: '#8f5d2a',
  },
  {
    id: 'love',
    name: 'Rose Letters',
    intent: 'Love diary',
    accent: '#c13f6f',
  },
  {
    id: 'office',
    name: 'Executive Slate',
    intent: 'Office notes',
    accent: '#3f6b83',
  },
  {
    id: 'travel',
    name: 'Atlas Fieldbook',
    intent: 'Travel memories',
    accent: '#24866f',
  },
  {
    id: 'night',
    name: 'Midnight Archive',
    intent: 'Private thoughts',
    accent: '#6651b8',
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
