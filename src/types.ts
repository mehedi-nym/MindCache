export type ThemeId = 'classic' | 'love' | 'office' | 'travel' | 'night';

export type StampType = 'sealed' | 'remembered' | 'private' | 'approved' | 'dream';

export type DiaryRecord = {
  id: string;
  name: string;
  themeId: ThemeId;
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
  signature?: string;
};

export type Theme = {
  id: ThemeId;
  name: string;
  intent: string;
  accent: string;
  coverClass: string;
  pageClass: string;
};
