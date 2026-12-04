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
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { decryptEntry, encryptEntry } from '../crypto';
import { getEntry, getEntryDates, saveEntry } from '../db';
import { coverBackground, coverPatternOverlay, prettyDate, shiftDate, themes, todayKey } from '../data';
import type { DiaryEntry, DiaryRecord, StampType, ThemeId } from '../types';

type DiaryReaderProps = {
  session: { diary: DiaryRecord; key: CryptoKey };
  onExit: () => void;
};

// Seals are now optional — a fresh page starts with no seal at all.
const emptyEntry: DiaryEntry = { body: '', stamp: undefined };

// Each seal reads as a distinct little wax stamp: its own icon, color, and tilt.
const stampConfig: Record<StampType, { label: string; icon: LucideIcon; ring: string; bg: string; text: string; rotate: string }> = {
  sealed: { label: 'Sealed', icon: Lock, ring: 'ring-amber-800/25', bg: 'bg-amber-50', text: 'text-amber-900', rotate: '-rotate-3' },
  remembered: { label: 'Remembered', icon: BookmarkCheck, ring: 'ring-emerald-800/25', bg: 'bg-emerald-50', text: 'text-emerald-900', rotate: 'rotate-2' },
  private: { label: 'Private', icon: EyeOff, ring: 'ring-violet-800/25', bg: 'bg-violet-50', text: 'text-violet-900', rotate: '-rotate-2' },
  approved: { label: 'Approved', icon: BadgeCheck, ring: 'ring-sky-800/25', bg: 'bg-sky-50', text: 'text-sky-900', rotate: 'rotate-3' },
  dream: { label: 'Dream', icon: Moon, ring: 'ring-fuchsia-800/25', bg: 'bg-fuchsia-50', text: 'text-fuchsia-900', rotate: '-rotate-1' },
};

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

export function DiaryReader({ session, onExit }: DiaryReaderProps) {
  const { diary, key } = session;
  const [date, setDate] = useState(todayKey());
  const [entry, setEntry] = useState<DiaryEntry>(emptyEntry);
  const [savedAt, setSavedAt] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [direction, setDirection] = useState(1);
  const [status, setStatus] = useState('');
  const [dirty, setDirty] = useState(false);
  const [showSignature, setShowSignature] = useState(false);
  const [processingSignature, setProcessingSignature] = useState(false);
  const [showStampPicker, setShowStampPicker] = useState(false);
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
    setEntry((current) => ({ ...current, stamp: value }));
    setDirty(true);
    setShowStampPicker(false);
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

  const pagePaper: Record<ThemeId, string> = {
    classic: '#fffdf7', love: '#fff8f8', office: '#f7fafb', travel: '#f8fbf5', night: '#f8f8fb',
    sunset: '#fff9f0', sage: '#f8faf4', blush: '#fff7f8', ink: '#f7f7f6', citrus: '#fffdf1',
    lagoon: '#f3fafb', stone: '#faf9f6', plum: '#fbf7fa',
  };
  const pageBackground = {
    backgroundImage: `linear-gradient(90deg, ${theme.accent}18 0 42px, transparent 42px), repeating-linear-gradient(${
      pagePaper[theme.id]
    } 0 31px, rgba(90,80,65,0.12) 32px)`,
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

      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[300px_1fr] lg:gap-10 lg:px-10 lg:py-10">
        {/* === LEFT: the desk drawer === */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit lg:self-start">
          {/* The book, now rendered with its real cover — gradient/duotone/pattern */}
          <div
            className={`relative flex min-h-[200px] flex-col justify-between overflow-hidden rounded-l-md rounded-r-xl border-2 border-black/10 p-6 shadow-xl ${coverTextClass}`}
            style={{ background: coverBackground(theme) }}
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-black/15" />
            <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: coverPatternOverlay(theme.pattern) }} />
            <div className="relative flex items-start justify-between">
              <span className={`font-mono text-[10px] uppercase tracking-widest ${coverMutedClass}`}>{theme.name} pattern</span>
              <ShieldCheck size={16} className="stroke-[1.5] opacity-70" />
            </div>
            <div className="relative mt-auto space-y-1">
              <strong className="block text-2xl font-normal tracking-tight">{diary.name}</strong>
              <span className={`block text-[10px] uppercase tracking-[0.25em] ${coverMutedClass}`}>{diary.entryCount} pages · unlocked</span>
            </div>
            <Feather size={56} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 opacity-[0.1]" />
          </div>

          {/* Primary actions */}
          <div className="grid gap-2 border border-stone-950/5 bg-white/70 p-3 shadow-inner">
            <button
              onClick={onExit}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-left text-sm font-medium text-stone-700 transition-colors hover:bg-white"
            >
              <LogOut size={16} className="stroke-[1.5] text-stone-500" /> Lock and exit
            </button>
            <button
              onClick={exportLocal}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-left text-sm font-medium text-stone-700 transition-colors hover:bg-white"
            >
              <Download size={16} className="stroke-[1.5] text-stone-500" /> Export manifest
            </button>
          </div>

          {/* Encryption reassurance card */}
          <div className="border border-stone-950/5 bg-white/70 p-5 shadow-inner">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
              <Lock size={13} className="stroke-[1.5]" /> Encrypted locally
            </div>
            <p className="mt-3 font-serif text-sm italic leading-relaxed text-stone-600">
              This page is sealed before it ever touches storage — encrypted on this device, inside IndexedDB, before it's saved.
            </p>
          </div>

          {/* Written dates ledger */}
          <div className="border border-stone-950/5 bg-white/70 p-5 shadow-inner">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone-400">Written dates</span>
              {!isToday && (
                <button
                  onClick={jumpToday}
                  className="font-mono text-[10px] uppercase tracking-widest text-stone-500 underline decoration-stone-300 underline-offset-4 hover:text-stone-900"
                >
                  Today
                </button>
              )}
            </div>
            <div className="mt-3 grid gap-1.5">
              {dates.length ? (
                dates
                  .slice(-8)
                  .reverse()
                  .map((writtenDate) => {
                    const active = writtenDate === date;
                    return (
                      <button
                        key={writtenDate}
                        onClick={() => {
                          if (dirty) void save();
                          setDate(writtenDate);
                        }}
                        className={`flex items-center gap-2 rounded px-3 py-2 text-left text-sm transition-colors ${
                          active ? 'bg-[#3c3732] text-stone-50' : 'text-stone-700 hover:bg-white'
                        }`}
                      >
                        <CircleDot size={11} className="text-stone-300" />
                        <span className="font-mono text-[13px] tracking-tight">{writtenDate}</span>
                      </button>
                    );
                  })
              ) : (
                <small className="font-serif text-sm italic text-stone-500">No saved pages yet</small>
              )}
            </div>
          </div>
        </aside>

        {/* === RIGHT: the open page === */}
        <section className="space-y-5">
          {/* Date navigator */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-stone-950/5 bg-white/70 px-4 py-3 shadow-inner sm:px-6">
            <div className="inline-flex items-center gap-3 text-stone-700">
              <CalendarDays size={17} className="stroke-[1.5] text-stone-500" />
              <span className="text-sm font-medium tracking-tight">{prettyDate(date)}</span>
              {isToday && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-emerald-700">
                  today
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {dirty && (
                <span className="mr-1 hidden font-mono text-[10px] uppercase tracking-widest text-amber-700 sm:inline">
                  unsaved
                </span>
              )}
              <button
                onClick={() => move(-1)}
                title="Previous date"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-950/10 bg-white text-stone-600 transition-colors hover:border-stone-950/30 hover:text-stone-950"
              >
                <ChevronLeft size={18} className="stroke-[1.5]" />
              </button>
              <button
                onClick={() => move(1)}
                title="Next date"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-950/10 bg-white text-stone-600 transition-colors hover:border-stone-950/30 hover:text-stone-950"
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
              className="overflow-hidden border border-stone-950/10 shadow-[0_30px_90px_rgba(15,23,42,0.08)]"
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
                className="min-h-[380px] w-full resize-none border-0 bg-transparent px-6 py-10 font-serif text-lg leading-8 text-stone-950 outline-none placeholder:font-serif placeholder:italic placeholder:text-stone-400 sm:px-10 sm:py-12 sm:text-xl"
              />

              {/* Footer of the page: seal (optional) + timestamp/signature */}
              <div className="flex flex-col gap-5 border-t border-stone-950/10 px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <div className="flex items-center gap-4">
                  {/* Seal — a real wax-stamp look, shown only if one is chosen */}
                  <div className="relative">
                    {activeStamp ? (
                      <button
                        onClick={() => setShowStampPicker((current) => !current)}
                        className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full ring-2 ${activeStamp.ring} ${activeStamp.bg} ${activeStamp.rotate} shadow-sm transition-transform hover:scale-105`}
                        title="Change seal"
                      >
                        <span className="flex flex-col items-center gap-1">
                          <activeStamp.icon size={20} className={activeStamp.text} />
                          <span className={`font-mono text-[9px] font-bold uppercase tracking-wider ${activeStamp.text}`}>
                            {activeStamp.label}
                          </span>
                        </span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowStampPicker((current) => !current)}
                        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-stone-300 text-stone-400 transition-colors hover:border-stone-400 hover:text-stone-600"
                        title="Add a seal"
                      >
                        <span className="flex flex-col items-center gap-1">
                          <Plus size={18} />
                          <span className="font-mono text-[8px] uppercase tracking-wider">No seal</span>
                        </span>
                      </button>
                    )}

                    {/* Seal picker popover */}
                    <AnimatePresence>
                      {showStampPicker && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.96 }}
                          transition={{ duration: 0.15 }}
                          className="absolute bottom-full left-0 z-20 mb-3 flex flex-wrap gap-1.5 rounded-lg border border-stone-950/10 bg-white p-2.5 shadow-xl"
                          style={{ width: 'max-content', maxWidth: '15rem' }}
                        >
                          {(Object.entries(stampConfig) as [StampType, typeof stampConfig[StampType]][]).map(([value, config]) => (
                            <button
                              key={value}
                              onClick={() => setStamp(value)}
                              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-all ${
                                entry.stamp === value
                                  ? `${config.ring} ring-2 ${config.bg} ${config.text}`
                                  : 'border-stone-950/10 text-stone-500 hover:border-stone-950/30 hover:text-stone-800'
                              }`}
                            >
                              <config.icon size={12} /> {config.label}
                            </button>
                          ))}
                          <button
                            onClick={() => setStamp(undefined)}
                            className="flex items-center gap-1.5 rounded-full border border-dashed border-stone-300 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-stone-400 transition-colors hover:border-stone-400 hover:text-stone-600"
                          >
                            <X size={12} /> None
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="flex min-h-[70px] flex-col justify-end gap-2">
                    {entry.timestamp ? (
                      <span className="font-mono text-xs text-stone-600">{entry.timestamp}</span>
                    ) : (
                      <small className="font-serif text-xs italic text-stone-400">No timestamp</small>
                    )}
                    {entry.signature ? (
                      <button onClick={() => setShowSignature(true)} className="group relative w-fit">
                        <img src={entry.signature} alt="Uploaded signature" className="max-h-14 max-w-[200px] object-contain" />
                        <span className="absolute -right-1 -top-1 hidden rounded-full bg-white p-0.5 shadow group-hover:block">
                          <FileSignature size={12} className="text-stone-500" />
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border border-stone-950/5 bg-white/70 p-4 shadow-inner">
            <div className="flex flex-wrap gap-2.5">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => save()}
                className="flex items-center gap-2 rounded-r-xl rounded-l-md border-2 border-stone-950/10 bg-[#3c3732] px-4 py-2.5 text-sm font-normal text-stone-50 shadow-md transition-shadow hover:shadow-lg"
              >
                <Save size={16} className="stroke-[1.5]" /> Save encrypted
              </motion.button>
              <button
                onClick={addTimestamp}
                className="flex items-center gap-2 rounded border border-stone-950/15 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-950/40"
              >
                <CalendarDays size={16} className="stroke-[1.5]" /> Timestamp
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={processingSignature}
                className="flex items-center gap-2 rounded border border-stone-950/15 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-950/40 disabled:cursor-progress disabled:opacity-60"
              >
                <Upload size={16} className="stroke-[1.5]" /> {processingSignature ? 'Cleaning up…' : 'Signature'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => uploadSignature(event.target.files?.[0])}
              />
            </div>

            <span className="font-mono text-xs text-stone-500">
              {status || `${wordCount} words${savedAt ? ` · saved ${savedAt}` : ''}`}
            </span>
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
