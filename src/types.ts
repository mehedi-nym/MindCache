// 1. Extend ThemeId with the new modern covers
export type ThemeId =
  | 'classic'
  | 'love'
  | 'office'
  | 'travel'
  | 'night'
  | 'sunset'
  | 'sage'
  | 'blush'
  | 'ink'
  | 'citrus'
  | 'lagoon'
  | 'stone'
  | 'plum';

export type StampType = 'sealed' | 'remembered' | 'private' | 'approved' | 'dream';
export type DiaryFont = 'sans' | 'serif' | 'caveat' | 'kalam';

// 2. New supporting unions for cover rendering — add these anywhere above `Theme`
export type CoverStyle = 'gradient' | 'duotone' | 'pattern' | 'solid';
export type CoverPattern = 'none' | 'dots' | 'grid' | 'waves' | 'topo' | 'plus' | 'diagonal' | 'botanical' | 'stars' | 'checks' | 'flowers' | 'sun' | 'speckles';
export type ThemeCategory = 'minimal' | 'bold' | 'pastel' | 'dark' | 'nature' | 'classic';

export type DiaryRecord = {
  id: string;
  name: string;
  themeId: ThemeId;
  font?: DiaryFont;
  question: string;
  passwordSalt: string;
  passwordHash: string;
  recoverySalt: string;
  recoveryHash: string;
  dataKeyWrappedByPassword?: string;
  passwordWrapIv?: string;
  dataKeyWrappedByRecovery?: string;
  recoveryWrapIv?: string;
  createdAt: string;
  updatedAt: string;
  entryCount: number;
};

export type EntryRecord = {
  id: string;
  diaryId: string;
  date: string;
  cipherText: string;
  iv: string;
  updatedAt: string;
};

export type DiaryEntry = {
  body: string;
  timestamp?: string;
  stamp?: StampType;
  stampLabel?: string;
  stampEmoji?: string;
  signature?: string;
};

// 3. Extend Theme itself with the new cover fields
export type Theme = {
  id: ThemeId;
  name: string;
  intent: string;
  accent: string;
  accentSoft?: string;
  style: CoverStyle;
  pattern?: CoverPattern;
  category: ThemeCategory;
  textColor?: 'light' | 'dark';
};
