import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSignature,
  Lock,
  LogOut,
  Save,
  Upload,
  ShieldCheck,
  Feather,
  CircleDot,
  X,
  BookmarkCheck,
  EyeOff,
  BadgeCheck,
  Moon,
  Plus,
  Smile,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { decryptEntry, encryptEntry } from '../crypto';
import { getEntry, getEntryDates, saveEntry, updateDiaryFont } from '../db';
import { coverBackground, coverPatternOverlay, prettyDate, shiftDate, themes, todayKey } from '../data';
import type { DiaryEntry, DiaryFont, DiaryRecord, StampType, ThemeId } from '../types';

type DiaryReaderProps = {
  session: { diary: DiaryRecord; key: CryptoKey };
  onExit: () => void;
  isDarkMode: boolean;
};

// Seals are now optional — a fresh page starts with no seal at all.
const emptyEntry: DiaryEntry = { body: '', stamp: undefined };
const diaryFonts: { id: DiaryFont; label: string; sample: string; family: string }[] = [
  { id: 'sans', label: 'Plain', sample: 'My day', family: 'Arial, Helvetica, sans-serif' },
  { id: 'serif', label: 'Book', sample: 'My day', family: "Georgia, 'Times New Roman', serif" },
  { id: 'caveat', label: 'Handwriting', sample: 'My day', family: '"MindCache Caveat", cursive' },
  { id: 'kalam', label: 'Neat script', sample: 'My day', family: '"MindCache Kalam", cursive' },
];

// Each seal reads as a distinct little wax stamp: its own icon, color, and tilt.
const stampConfig: Record<StampType, { label: string; icon: LucideIcon; ring: string; bg: string; text: string; rotate: string }> = {
  sealed: { label: 'Sealed', icon: Lock, ring: 'ring-amber-800/25', bg: 'bg-amber-50', text: 'text-amber-900', rotate: '-rotate-3' },
  remembered: { label: 'Remembered', icon: BookmarkCheck, ring: 'ring-emerald-800/25', bg: 'bg-emerald-50', text: 'text-emerald-900', rotate: 'rotate-2' },
  private: { label: 'Private', icon: EyeOff, ring: 'ring-violet-800/25', bg: 'bg-violet-50', text: 'text-violet-900', rotate: '-rotate-2' },
  approved: { label: 'Approved', icon: BadgeCheck, ring: 'ring-sky-800/25', bg: 'bg-sky-50', text: 'text-sky-900', rotate: 'rotate-3' },
  dream: { label: 'Dream', icon: Moon, ring: 'ring-fuchsia-800/25', bg: 'bg-fuchsia-50', text: 'text-fuchsia-900', rotate: '-rotate-1' },
};

const stampEmojiLibrary = ['❤️', '💛', '💚', '💙', '💜', '⭐', '🌙', '☀️', '🌈', '🍀', '🌸', '🌻', '🌿', '🍃', '🦋', '🐝', '🐾', '☕', '🍰', '🎂', '🎉', '🎈', '🎁', '📚', '✏️', '📝', '💌', '💡', '🏠', '🌍', '✈️', '🏖️', '💪', '🙏', '😊', '✨', '🔥', '✅', '💭', '🔒'];
type CustomStamp = { label: string; emoji: string };
const customStampsKey = (diaryId: string) => `mindcache:stamps:${diaryId}`;

function loadCustomStamps(diaryId: string): CustomStamp[] {
  try {
    const stored = localStorage.getItem(customStampsKey(diaryId));
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed)
      ? parsed.filter((stamp): stamp is CustomStamp => Boolean(stamp && typeof stamp.label === 'string' && typeof stamp.emoji === 'string'))
      : [];
  } catch {
    return [];
  }
}

// Strips a near-white/near-corner background out of an uploaded signature image,
// so it sits on the page like real ink instead of a white sticker.
function stripSignatureBackground(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0);
      try {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        // Reference color sampled from the top-left corner (assumed background).
        const refR = data[0];
        const refG = data[1];
        const refB = data[2];
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const distToWhite = Math.sqrt((255 - r) ** 2 + (255 - g) ** 2 + (255 - b) ** 2);
          const distToRef = Math.sqrt((refR - r) ** 2 + (refG - g) ** 2 + (refB - b) ** 2);
          if (distToWhite < 62 || distToRef < 26) {
            data[i + 3] = 0;
          }
        }
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        // Canvas may be tainted (e.g. cross-origin) — fall back to the original image.
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function DiaryReader({ session, onExit, isDarkMode }: DiaryReaderProps) {
  const { diary, key } = session;
  const [date, setDate] = useState(todayKey());
  const [entry, setEntry] = useState<DiaryEntry>(emptyEntry);
  const [font, setFont] = useState<DiaryFont>(diary.font ?? 'serif');
  const [savedAt, setSavedAt] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [direction, setDirection] = useState(1);
  const [status, setStatus] = useState('');
  const [dirty, setDirty] = useState(false);
  const [showSignature, setShowSignature] = useState(false);
  const [processingSignature, setProcessingSignature] = useState(false);
  const [showStampPicker, setShowStampPicker] = useState(false);
  const [customStamps, setCustomStamps] = useState<CustomStamp[]>(() => loadCustomStamps(diary.id));
  const [newStampLabel, setNewStampLabel] = useState('');
  const [newStampEmoji, setNewStampEmoji] = useState('⭐');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const theme = themes.find((item) => item.id === diary.themeId) ?? themes[0];
  const coverTextClass = theme.textColor === 'dark' ? 'text-stone-900' : 'text-white';
  const coverMutedClass = theme.textColor === 'dark' ? 'text-stone-700/70' : 'text-white/70';

  useEffect(() => {
    let alive = true;

    async function load() {
      setStatus('Loading page...');
      const record = await getEntry(diary.id, date);
      if (!alive) return;
      if (record) {
        setEntry(await decryptEntry(record.cipherText, record.iv, key));
      } else {
        setEntry({ ...emptyEntry });
      }
      setDates(await getEntryDates(diary.id));
      setStatus('');
      setDirty(false);
      setShowStampPicker(false);
    }

    void load();
    return () => {
      alive = false;
    };
  }, [date, diary.id, key]);

  const save = async (nextEntry = entry) => {
    const encrypted = await encryptEntry(nextEntry, key);
    const now = new Date().toISOString();
    await saveEntry({
      id: `${diary.id}:${date}`,
      diaryId: diary.id,
      date,
      cipherText: encrypted.cipherText,
      iv: encrypted.iv,
      updatedAt: now,
    });
    setSavedAt(new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(now)));
    setDates(await getEntryDates(diary.id));
    setDirty(false);
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [entry, date]);

  const move = (amount: number) => {
    if (dirty) void save();
    setDirection(amount);
    setDate((current) => shiftDate(current, amount));
  };

  const jumpToday = () => {
    if (dirty) void save();
    setDirection(1);
    setDate(todayKey());
  };

  const addTimestamp = () => {
    const stampTime = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date());
    setEntry((current) => ({ ...current, timestamp: stampTime }));
    setDirty(true);
  };

  const uploadSignature = async (file: File | undefined) => {
    if (!file) return;
    setProcessingSignature(true);
    const raw = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const cleaned = await stripSignatureBackground(raw);
    setEntry((current) => ({ ...current, signature: cleaned }));
    setDirty(true);
    setProcessingSignature(false);
  };

  const removeSignature = () => {
    setEntry((current) => ({ ...current, signature: undefined }));
    setDirty(true);
  };

  const setStamp = (value: StampType | undefined) => {
    setEntry((current) => ({ ...current, stamp: value, stampLabel: undefined, stampEmoji: undefined }));
    setDirty(true);
    setShowStampPicker(false);
  };

  const chooseCustomStamp = (stamp: CustomStamp) => {
    setEntry((current) => ({ ...current, stamp: undefined, stampLabel: stamp.label, stampEmoji: stamp.emoji }));
    setDirty(true);
    setShowStampPicker(false);
  };

  const createCustomStamp = () => {
    const label = newStampLabel.trim();
    if (!label) return;
    const stamp = { label, emoji: newStampEmoji };
    const next = [stamp, ...customStamps.filter((item) => !(item.label.toLowerCase() === label.toLowerCase() && item.emoji === newStampEmoji))];
    setCustomStamps(next);
    localStorage.setItem(customStampsKey(diary.id), JSON.stringify(next));
    chooseCustomStamp(stamp);
    setNewStampLabel('');
  };

  const changeFont = (value: DiaryFont) => {
    setFont(value);
    void updateDiaryFont(diary.id, value);
  };

  const exportLocal = () => {
    const payload = {
      diary: { id: diary.id, name: diary.name, themeId: diary.themeId },
      warning: 'Export contains encrypted local records only. Keep your password safe.',
      exportedAt: new Date().toISOString(),
      dates,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `mindcache-${diary.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const wordCount = useMemo(() => entry.body.trim().split(/\s+/).filter(Boolean).length, [entry.body]);
  const isToday = date === todayKey();
  const activeStamp = entry.stamp ? stampConfig[entry.stamp] : null;
  const activeStampLabel = entry.stampLabel || activeStamp?.label;

  const pagePaper: Record<ThemeId, string> = {
    classic: '#fffdf7', love: '#fff8f8', office: '#f7fafb', travel: '#f8fbf5', night: '#f8f8fb',
    sunset: '#fff9f0', sage: '#f8faf4', blush: '#fff7f8', ink: '#f7f7f6', citrus: '#fffdf1',
    lagoon: '#f3fafb', stone: '#faf9f6', plum: '#fbf7fa',
  };
  const darkPagePaper: Record<ThemeId, string> = {
    classic: '#292a24', love: '#302629', office: '#252b2e', travel: '#252c27', night: '#282831',
    sunset: '#302923', sage: '#292d25', blush: '#302729', ink: '#252525', citrus: '#302e22',
    lagoon: '#232c2e', stone: '#2b2a27', plum: '#2d252d',
  };
  const pageBackground = {
    backgroundImage: `linear-gradient(90deg, ${theme.accent}24 0 42px, transparent 42px), repeating-linear-gradient(${isDarkMode ? darkPagePaper[theme.id] : pagePaper[theme.id]} 0 31px, ${isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(90,80,65,0.12)'} 32px)`,
  };

  return (
    <motion.section
      className="relative min-h-screen bg-[#fbfaf6] text-stone-900"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(135deg,#f7f6f0_0%,#eeeee7_100%)]" />
      <div className="pointer-events-none fixed inset-0 opacity-40 [background-image:linear-gradient(rgba(41,37,36,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(41,37,36,0.035)_1px,transparent_1px)] [background-size:36px_36px]" />

      <div className="relative z-10 mx-auto grid max-w-[1320px] grid-cols-1 gap-0 overflow-hidden rounded-md border border-stone-900/10 px-3 py-4 shadow-[0_18px_45px_rgba(44,38,28,0.12)] sm:px-6 lg:grid-cols-[310px_minmax(0,1fr)] lg:px-0 lg:py-0 lg:shadow-[0_30px_80px_rgba(44,38,28,0.2)]">
        <aside className="relative flex flex-col gap-5 border-b border-stone-900/10 bg-[#f1eee5] p-4 sm:p-6 lg:border-b-0 lg:border-r-0 lg:shadow-[inset_-12px_0_18px_-16px_rgba(50,40,25,0.7)]">
          {/* The book, now rendered with its real cover — gradient/duotone/pattern */}
          <div
            className={`mc-cover relative flex min-h-[170px] flex-col justify-between overflow-hidden rounded-l-sm rounded-r-lg border border-black/15 p-5 shadow-md ${coverTextClass}`}
            style={{ background: coverBackground(theme) }}
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-black/15" />
            <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: coverPatternOverlay(theme.pattern) }} />
            <div className="relative flex items-start justify-between">
              <span className={`font-serif text-xs ${coverMutedClass}`}>{theme.name}</span>
              <ShieldCheck size={16} className="stroke-[1.5] opacity-70" />
            </div>
            <div className="relative mt-auto space-y-1">
              <strong className="block text-2xl font-normal tracking-tight">{diary.name}</strong>
              <span className={`block text-xs ${coverMutedClass}`}>{diary.entryCount} {diary.entryCount === 1 ? 'page' : 'pages'}</span>
            </div>
            <Feather size={56} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 opacity-[0.1]" />
          </div>

          <div className="space-y-3 border-b border-stone-900/10 pb-5">
            <p className="text-sm font-medium text-stone-700">Writing style</p>
            <div className="grid grid-cols-2 gap-2">
              {diaryFonts.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={font === option.id}
                  onClick={() => changeFont(option.id)}
                  className={`min-h-14 rounded-sm border px-2 py-1.5 text-center transition-colors ${
                    font === option.id ? 'border-stone-700 bg-white text-stone-950 shadow-sm' : 'border-stone-300/80 bg-[#faf9f5] text-stone-600 hover:border-stone-500'
                  }`}
                >
                  <span className="block text-base leading-5" style={{ fontFamily: option.family }}>{option.sample}</span>
                  <span className="block text-[11px] leading-4">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => save()}
              className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-sm bg-stone-800 px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
            >
              <Save size={16} /> Save page
            </motion.button>
            <button
              onClick={addTimestamp}
              className="flex min-h-10 items-center justify-center gap-2 rounded-sm border border-stone-300 bg-white/80 px-2 py-2 text-xs text-stone-700 hover:bg-white"
            >
              <CalendarDays size={15} /> Add date
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={processingSignature}
              className="flex min-h-10 items-center justify-center gap-2 rounded-sm border border-stone-300 bg-white/80 px-2 py-2 text-xs text-stone-700 hover:bg-white disabled:opacity-60"
            >
              <Upload size={15} /> {processingSignature ? 'Adding…' : 'Add signature'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => uploadSignature(event.target.files?.[0])} />
            <button
              onClick={() => setShowStampPicker((current) => !current)}
              className="col-span-2 flex min-h-10 items-center justify-center gap-2 rounded-sm border border-stone-300 bg-white/80 px-3 py-2 text-xs text-stone-700 hover:bg-white"
            >
              {entry.stampEmoji ? <span aria-hidden="true">{entry.stampEmoji}</span> : activeStamp ? <activeStamp.icon size={15} className={activeStamp.text} /> : <Plus size={15} />}
              {activeStampLabel ? `Stamp: ${activeStampLabel}` : 'Add a little stamp'}
            </button>
            {showStampPicker && (
              <div className="col-span-2 grid gap-3 rounded-sm border border-stone-300 bg-white p-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.entries(stampConfig) as [StampType, typeof stampConfig[StampType]][]).map(([value, config]) => (
                    <button key={value} onClick={() => setStamp(value)} className="flex items-center gap-2 rounded-sm px-2 py-2 text-left text-xs text-stone-700 hover:bg-stone-100">
                      <config.icon size={14} className={config.text} /> {config.label}
                    </button>
                  ))}
                </div>
                {customStamps.length > 0 && (
                  <div className="border-t border-stone-200 pt-2">
                    <p className="mb-1.5 text-xs font-medium text-stone-600">Your stamps</p>
                    <div className="flex flex-wrap gap-1.5">
                      {customStamps.map((stamp, index) => (
                        <button key={`${stamp.label}-${stamp.emoji}-${index}`} onClick={() => chooseCustomStamp(stamp)} className="flex items-center gap-1.5 rounded-sm border border-stone-200 px-2 py-1.5 text-xs text-stone-700 hover:bg-stone-100">
                          <span aria-hidden="true">{stamp.emoji}</span>{stamp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid gap-2 border-t border-stone-200 pt-2">
                  <label className="text-xs font-medium text-stone-600" htmlFor="custom-stamp-label">Make a stamp</label>
                  <div className="flex gap-2">
                    <input id="custom-stamp-label" value={newStampLabel} maxLength={24} onChange={(event) => setNewStampLabel(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); createCustomStamp(); } }} placeholder="Write a short label" className="min-w-0 flex-1 rounded-sm border border-stone-300 px-2 py-2 text-xs text-stone-800 outline-none focus:border-stone-600" />
                    <button type="button" onClick={createCustomStamp} disabled={!newStampLabel.trim()} className="rounded-sm bg-stone-800 px-3 text-xs text-white disabled:opacity-40">Add</button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Smile size={14} className="mr-1 text-stone-500" />
                    <div className="grid grid-cols-8 gap-1">
                      {stampEmojiLibrary.map((emoji) => (
                        <button key={emoji} type="button" aria-label={`Choose ${emoji}`} aria-pressed={newStampEmoji === emoji} onClick={() => setNewStampEmoji(emoji)} className={`flex h-7 w-7 items-center justify-center rounded-sm text-base hover:bg-stone-100 ${newStampEmoji === emoji ? 'bg-stone-200 ring-1 ring-stone-500' : ''}`}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <button onClick={() => setStamp(undefined)} className="border-t border-stone-200 pt-2 text-left text-xs text-stone-500 hover:text-stone-800">Remove stamp from this page</button>
              </div>
            )}
          </div>

          <div className="border-t border-stone-900/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-stone-700">Pages</span>
              {!isToday && (
                <button onClick={jumpToday} className="text-xs text-stone-500 underline decoration-stone-300 underline-offset-4 hover:text-stone-900">Today</button>
              )}
            </div>
            <div className="mt-2 grid gap-1">
              {dates.length ? (
                dates.slice(-8).reverse().map((writtenDate) => {
                  const active = writtenDate === date;
                  return (
                    <button
                      key={writtenDate}
                      onClick={() => {
                        if (dirty) void save();
                        setDate(writtenDate);
                      }}
                      className={`flex items-center gap-2 rounded-sm px-3 py-2 text-left text-sm transition-colors ${active ? 'bg-stone-800 text-white' : 'text-stone-700 hover:bg-white/80'}`}
                    >
                      <CircleDot size={12} className="shrink-0 opacity-60" />
                      <span>{prettyDate(writtenDate)}</span>
                    </button>
                  );
                })
              ) : (
                <small className="py-1 text-sm text-stone-500">Your saved pages will show up here.</small>
              )}
            </div>
          </div>

          <div className="mt-auto grid gap-1 border-t border-stone-900/10 pt-3">
            <button
              onClick={onExit}
              className="flex items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-stone-600 transition-colors hover:bg-white/70"
            >
              <LogOut size={15} /> Lock and leave
            </button>
            <button
              onClick={exportLocal}
              className="flex items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-stone-600 transition-colors hover:bg-white/70"
            >
              <Download size={15} /> Save a backup
            </button>
          </div>
        </aside>

        {/* === RIGHT: the open page === */}
        <section className="flex min-w-0 flex-col gap-4 border-x border-stone-900/10 bg-[#fffdf7] p-4 sm:p-7 lg:border-y-0 lg:border-l-2 lg:border-l-stone-300/70 lg:border-r-0 lg:shadow-[inset_12px_0_18px_-16px_rgba(50,40,25,0.7)]">
          {/* Date navigator */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-900/10 px-1 pb-4 sm:px-2">
            <div className="grid gap-1 text-stone-700">
              <span className="text-xs text-stone-500">{diary.name}</span>
              <span className="font-serif text-xl leading-tight sm:text-2xl">{prettyDate(date)}</span>
              {isToday && <span className="text-xs text-emerald-700">Today</span>}
            </div>
            <div className="flex items-center gap-2">
              {dirty && (
                <span className="mr-1 hidden text-xs text-amber-700 sm:inline">
                  unsaved
                </span>
              )}
              <button
                onClick={() => move(-1)}
                title="Previous date"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-600 transition-colors hover:border-stone-500 hover:text-stone-950"
              >
                <ChevronLeft size={18} className="stroke-[1.5]" />
              </button>
              <button
                onClick={() => move(1)}
                title="Next date"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-600 transition-colors hover:border-stone-500 hover:text-stone-950"
              >
                <ChevronRight size={18} className="stroke-[1.5]" />
              </button>
            </div>
          </div>

          {/* The page itself */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.article
              key={date}
              custom={direction}
              style={pageBackground}
              className="flex min-h-[70vh] flex-1 flex-col overflow-hidden"
              initial={{ opacity: 0, rotateY: direction > 0 ? -24 : 24, x: direction > 0 ? 48 : -48 }}
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              exit={{ opacity: 0, rotateY: direction > 0 ? 24 : -24, x: direction > 0 ? -48 : 48 }}
              transition={{ duration: 0.38, ease: 'easeOut' }}
            >
              <textarea
                value={entry.body}
                onChange={(event) => {
                  setEntry((current) => ({ ...current, body: event.target.value }));
                  setDirty(true);
                }}
                placeholder="What happened today? Write anything you like..."
                className="diary-writing-text min-h-[58vh] w-full flex-1 resize-none border-0 bg-transparent px-7 py-12 text-lg leading-8 text-stone-950 outline-none placeholder:italic placeholder:text-stone-400 sm:px-12 sm:py-14 sm:text-xl"
                style={{ fontFamily: diaryFonts.find((item) => item.id === font)?.family }}
              />

              <div className="flex min-h-14 items-center justify-between gap-4 border-t border-stone-900/10 px-7 py-3 sm:px-12">
                <div className="flex items-center gap-3 text-xs text-stone-500">
                  {activeStampLabel && <span className={`flex items-center gap-1.5 ${activeStamp?.text ?? 'text-stone-700'}`}>{entry.stampEmoji ? <span>{entry.stampEmoji}</span> : activeStamp && <activeStamp.icon size={14} />} {activeStampLabel}</span>}
                  {entry.timestamp && <span>{entry.timestamp}</span>}
                </div>
                {entry.signature && (
                  <button onClick={() => setShowSignature(true)} className="group relative w-fit" aria-label="View signature">
                    <img src={entry.signature} alt="Your signature" className="max-h-12 max-w-[180px] object-contain" />
                    <span className="absolute -right-1 -top-1 hidden rounded-full bg-white p-0.5 shadow group-hover:block"><FileSignature size={12} className="text-stone-500" /></span>
                  </button>
                )}
              </div>
            </motion.article>
          </AnimatePresence>

          <div className="flex items-center justify-between gap-3 px-2 text-xs text-stone-500">
            <span>{status || `${wordCount} ${wordCount === 1 ? 'word' : 'words'}${savedAt ? ` · Saved ${savedAt}` : ''}`}</span>
            {dirty && <span className="text-amber-700">Not saved yet</span>}
          </div>
        </section>
      </div>

      {/* Signature lightbox */}
      <AnimatePresence>
        {showSignature && entry.signature && (
          <motion.div
            className="fixed inset-0 z-30 flex items-center justify-center bg-stone-950/40 p-6 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSignature(false)}
          >
            <motion.div
              className="relative max-w-md border border-stone-950/10 bg-white p-8 shadow-2xl"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                onClick={() => setShowSignature(false)}
                className="absolute right-3 top-3 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X size={16} />
              </button>
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-400">Signature on file</p>
              {/* Checkered backdrop shows the transparency clearly */}
              <div
                className="rounded"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #eee 25%, transparent 25%), linear-gradient(-45deg, #eee 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #eee 75%), linear-gradient(-45deg, transparent 75%, #eee 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              >
                <img src={entry.signature} alt="Uploaded signature" className="max-h-64 w-full object-contain" />
              </div>
              <button
                onClick={() => {
                  removeSignature();
                  setShowSignature(false);
                }}
                className="mt-6 font-mono text-[11px] uppercase tracking-widest text-rose-600 underline decoration-rose-200 underline-offset-4 hover:text-rose-700"
              >
                Remove signature
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
