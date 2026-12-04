import Dexie, { type Table } from 'dexie';
import type { DiaryFont, DiaryRecord, EntryRecord } from './types';

class MindCacheDb extends Dexie {
  diaries!: Table<DiaryRecord, string>;
  entries!: Table<EntryRecord, string>;

  constructor() {
    super('mindcache-local-vault');
    this.version(1).stores({
      diaries: 'id, updatedAt, themeId',
      entries: 'id, [diaryId+date], diaryId, date, updatedAt',
    });
  }
}

export const db = new MindCacheDb();

export const listDiaries = () =>
  db.diaries.orderBy('updatedAt').reverse().toArray();

export const getDiary = (id: string) => db.diaries.get(id);

export const saveDiary = (diary: DiaryRecord) => db.diaries.put(diary);

export const updateDiaryFont = (id: string, font: DiaryFont) =>
  db.diaries.update(id, { font });

export const getEntry = (diaryId: string, date: string) =>
  db.entries.where('[diaryId+date]').equals([diaryId, date]).first();

export const getEntryDates = (diaryId: string) =>
  db.entries
    .where('diaryId')
    .equals(diaryId)
    .toArray()
    .then((entries) => entries.map((entry) => entry.date).sort());

export async function saveEntry(entry: EntryRecord) {
  await db.entries.put(entry);
  const count = await db.entries.where('diaryId').equals(entry.diaryId).count();
  const diary = await db.diaries.get(entry.diaryId);
  if (diary) {
    await db.diaries.put({ ...diary, entryCount: count, updatedAt: entry.updatedAt });
  }
}
