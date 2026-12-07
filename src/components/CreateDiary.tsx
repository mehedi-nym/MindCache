import { motion, type Variants } from 'framer-motion';
import { Lock, Sparkles, Feather, ShieldCheck, KeyRound, HelpCircle, Star, LayoutGrid, ChevronDown } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createDiaryDataKey, hashSecret, randomId, randomSalt, wrapDiaryDataKey } from '../crypto';
import { saveDiary } from '../db';
import {
  coverBackground,
  coverPatternOverlay,
  getFavoriteThemeIds,
  themeCategories,
  themes,
  toggleFavoriteThemeId,
} from '../data';
import type { DiaryRecord, ThemeCategory, ThemeId } from '../types';

type CreateDiaryProps = {
  onCancel: () => void;
  onCreated: (diary: DiaryRecord, key: CryptoKey) => void;
};

const sceneVariants: Variants = {
  hidden: { opacity: 0, scale: 1.05 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 1.0, ease: [0.16, 1, 0.3, 1], staggerChildren: 0.12 },
  },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.5 } },
};
const elementVariants: Variants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.25, 0.1, 0.25, 1] } },
};

// Height of the sticky Topbar (min-h-16 = 4rem). The scene sits below it instead of under it.
const TOPBAR_OFFSET = '4rem';

// Fixed recovery question bank — kept as a closed list so the exact wording
// used to hash the answer never drifts between creation and recovery.
const RECOVERY_QUESTIONS = [
  'What place always makes you feel safe?',
  'What was the name of your first pet?',
  'What is a memory you never want to forget?',
  'Who is someone you trust completely?',
  'What song takes you back to a specific moment?',
  'What is your favorite comfort food?',
];

const DIARY_NAME_SUGGESTIONS: Record<ThemeId, readonly string[]> = {
  classic: ['Daylight', 'Dear Days', 'Little Life', 'Day by Day', 'Life Notes'],
  love: ['Amorette', 'Heartlines', 'Dearest', 'Love Letters', 'Ever Yours'],
  office: ['The Desk', 'Work Mode', 'Daily Brief', 'Mind at Work', 'The Edit'],
  travel: ['Wanderlust', 'Elsewhere', 'Roam Notes', 'Postcards', 'Wayfarer'],
  night: ['Moonlit', 'Afterglow', 'Midnight Muse', 'Quiet Hours', 'Nocturne'],
  sunset: ['Golden Hour', 'Sunlit', 'Little Wins', 'Dayglow', 'Good Things'],
  sage: ['Stillness', 'Slow Living', 'Serenity', 'Soft Days', 'Breathe'],
  blush: ['Petal Notes', 'Dear Me', 'Rosy Days', 'Inner Bloom', 'Muse'],
  ink: ['Unfiltered', 'Raw Pages', 'Deep Within', 'The Untold', 'Unspoken'],
  citrus: ['Fresh Start', 'New Chapter', 'Daybreak', 'Bloom Ahead', 'Next Up'],
  lagoon: ['Wonderland', 'Blue Sky', 'Wild Ideas', 'Daydreams', 'Imagine'],
  stone: ['Keepsake', 'Fragments', 'Little Things', 'Memoir', 'Collected'],
  plum: ['Afterthoughts', 'Velvet Hours', 'Last Light', 'The Epilogue', 'Midnight Notes'],
};

export function CreateDiary({ onCancel, onCreated }: CreateDiaryProps) {
  const [name, setName] = useState('');
  const [nameWasEdited, setNameWasEdited] = useState(false);
  const [nameIsLoading, setNameIsLoading] = useState(true);
  const [suggestionNumber, setSuggestionNumber] = useState(0);
  const [password, setPassword] = useState('');
  const [question, setQuestion] = useState(RECOVERY_QUESTIONS[0]);
  const [answer, setAnswer] = useState('');
  const [themeId, setThemeId] = useState<ThemeId>('classic');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<ThemeCategory | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => getFavoriteThemeIds());

  useEffect(() => {
    if (nameWasEdited) return;

    setNameIsLoading(true);
    const timer = window.setTimeout(() => {
      const options = DIARY_NAME_SUGGESTIONS[themeId].filter((option) => option !== name);
      const pool = options.length ? options : DIARY_NAME_SUGGESTIONS[themeId];
      setName(pool[Math.floor(Math.random() * pool.length)]);
      setNameIsLoading(false);
    }, 850);

    return () => window.clearTimeout(timer);
  }, [themeId, suggestionNumber, nameWasEdited]);

  const suggestAnotherName = () => {
    setNameWasEdited(false);
    setSuggestionNumber((current) => current + 1);
  };

  const create = async () => {
    if (name.trim().length < 2 || password.length < 8 || answer.trim().length < 2) {
      setError('Use a diary name, an 8+ character password, and a recovery answer.');
      return;
    }
    setBusy(true);
    setError('');
    const now = new Date().toISOString();
    const passwordSalt = randomSalt();
    const recoverySalt = randomSalt();
    const dataKey = await createDiaryDataKey();
    const passwordWrapped = await wrapDiaryDataKey(dataKey, password, passwordSalt);
    const recoveryWrapped = await wrapDiaryDataKey(dataKey, answer.trim().toLowerCase(), recoverySalt);
    const diary: DiaryRecord = {
      id: randomId(),
      name: name.trim(),
      themeId,
      question: question.trim(),
      passwordSalt,
      passwordHash: await hashSecret(password, passwordSalt),
      recoverySalt,
      recoveryHash: await hashSecret(answer.trim().toLowerCase(), recoverySalt),
      dataKeyWrappedByPassword: passwordWrapped.cipherText,
      passwordWrapIv: passwordWrapped.iv,
      dataKeyWrappedByRecovery: recoveryWrapped.cipherText,
      recoveryWrapIv: recoveryWrapped.iv,
      createdAt: now,
      updatedAt: now,
      entryCount: 0,
    };
    await saveDiary(diary);
    onCreated(diary, dataKey);
  };

  const toggleFavorite = (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setFavorites(toggleFavoriteThemeId(id));
  };

  const visibleThemes = useMemo(() => {
    return themes.filter((theme) => {
      if (favoritesOnly && !favorites.includes(theme.id)) return false;
      if (category !== 'all' && theme.category !== category) return false;
      return true;
    });
  }, [category, favoritesOnly, favorites]);

  const selectedTheme = themes.find((t) => t.id === themeId) ?? themes[0];

  return (
    <motion.section
      className="fixed inset-x-0 bottom-0 w-full overflow-y-auto bg-[#fbfaf6] text-stone-900 select-none lg:overflow-hidden"
      style={{ top: TOPBAR_OFFSET, height: `calc(100dvh - ${TOPBAR_OFFSET})` }}
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={sceneVariants}
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,#f7f6f0_0%,#eeeee7_100%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(41,37,36,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(41,37,36,0.035)_1px,transparent_1px)] [background-size:36px_36px]" />

      <div
        className="relative z-10 mx-auto grid min-h-full w-full max-w-5xl grid-rows-[auto_auto_auto]
                   gap-[clamp(1rem,2.5vh,1.75rem)] px-5 sm:px-6 md:px-10
                   py-[clamp(0.75rem,2.5vh,2rem)] lg:h-full lg:grid-rows-[auto_1fr_auto]"
      >
        {/* --- HEADER --- */}
        <motion.header variants={elementVariants} className="flex items-center gap-4">
          <div className="shrink-0 rounded-full border-4 border-[#e9e3d9] bg-white p-[clamp(0.5rem,1.4vh,0.75rem)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.05),0_10px_20px_rgba(0,0,0,0.1)]">
            <ShieldCheck size={22} className="stroke-[1.5] text-stone-700" />
          </div>
          <div className="space-y-1">
            <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.3em] text-stone-500">
              <Sparkles size={12} /> NEW DIARY
            </span>
            <h1 className="text-[clamp(1.35rem,2.8vh,1.9rem)] font-light leading-tight tracking-tight text-stone-950">
              Make a diary of your own.
            </h1>
          </div>
        </motion.header>

        {/* --- MIDDLE --- */}
        <motion.div variants={elementVariants} className="min-h-0 overflow-visible pr-0 lg:overflow-y-auto lg:pr-1">
          <div className="grid gap-[clamp(1rem,2.5vh,1.75rem)] lg:grid-cols-[1.3fr_1fr] lg:items-start lg:gap-10">
            {/* LEFT: theme selection as actual book spines on a shelf */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-stone-400">
                  <LayoutGrid size={12} /> Pick a cover
                </p>
                <button
                  type="button"
                  onClick={() => setFavoritesOnly((current) => !current)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                    favoritesOnly
                      ? 'border-amber-300 bg-amber-50 text-amber-700'
                      : 'border-stone-950/10 text-stone-500 hover:border-stone-950/30 hover:text-stone-800'
                  }`}
                >
                  <Star size={11} className={favoritesOnly ? 'fill-amber-500 text-amber-500' : ''} />
                  Favorites
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {themeCategories.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                        active
                          ? 'border-stone-950 bg-stone-950 text-white'
                          : 'border-stone-950/10 text-stone-500 hover:border-stone-950/30 hover:text-stone-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {visibleThemes.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {visibleThemes.map((theme) => {
                    const active = themeId === theme.id;
                    const isFavorite = favorites.includes(theme.id);
                    const textClass = theme.textColor === 'dark' ? 'text-stone-900' : 'text-white';
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setThemeId(theme.id)}
                        className={`group relative flex flex-col items-center gap-2 rounded p-2 transition-all duration-200 ${
                          active ? 'bg-white shadow-md ring-2 ring-stone-950' : 'hover:bg-white/60'
                        }`}
                      >
                        {/* The book spine itself */}
                        <div
                          className={`mc-cover relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-l-[3px] rounded-r-lg border-2 border-black/10 p-2.5 shadow-md ${textClass}`}
                          style={{ background: coverBackground(theme) }}
                        >
                          {/* spine edge shading */}
                          <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-black/15" />
                          <div
                            className="pointer-events-none absolute inset-0"
                            style={{ backgroundImage: coverPatternOverlay(theme.pattern) }}
                          />

                          <div className="relative flex items-start justify-end">
                            <button
                              type="button"
                              onClick={(event) => toggleFavorite(theme.id, event)}
                              title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                              className="relative rounded-full p-0.5 transition-colors hover:bg-black/15"
                            >
                              <Star size={13} className={isFavorite ? 'fill-amber-400 text-amber-400' : 'opacity-70'} />
                            </button>
                          </div>

                          <div className="relative mx-1 border-y border-current/25 py-2 text-center">
                            <span className="block font-serif text-[clamp(0.8rem,1.5vw,1rem)] leading-tight">{theme.name}</span>
                            <span className="mt-1 block text-[8px] leading-tight opacity-75">{theme.intent}</span>
                          </div>

                          <Feather size={28} className="pointer-events-none relative self-end opacity-[0.15]" />

                          {active && (
                            <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-stone-950/85 px-2 py-0.5 font-mono text-[8px] uppercase tracking-widest text-white">
                              Picked
                            </span>
                          )}
                        </div>

                        <div className="w-full px-0.5 text-center">
                          <strong className="block truncate text-[12px] font-normal leading-tight tracking-tight text-stone-900">
                            {theme.name}
                          </strong>
                          <small className="mt-0.5 block truncate text-[10px] text-stone-500">{theme.intent}</small>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded border border-dashed border-stone-950/15 bg-white/50 p-6 text-center">
                  <Star size={18} className="mx-auto mb-2 text-stone-300" />
                  <p className="font-serif text-sm italic text-stone-500">
                    No favorite covers yet — star a few to see them here.
                  </p>
                </div>
              )}
            </div>

            {/* RIGHT: the form */}
            <div className="space-y-5 border border-stone-950/10 bg-[#fffefa] p-4 sm:p-6">
              <div className="space-y-5">
                <div className="grid gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="diary-name" className="flex items-center gap-2 text-sm font-medium text-stone-700">
                      <Feather size={12} /> Diary name
                    </label>
                    <button
                      type="button"
                      onClick={suggestAnotherName}
                      disabled={nameIsLoading}
                      className="text-xs text-stone-600 underline decoration-stone-300 underline-offset-4 hover:text-stone-900 disabled:opacity-50"
                    >
                      Try another name
                    </button>
                  </div>
                  <input
                    id="diary-name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setNameWasEdited(true);
                    }}
                    disabled={nameIsLoading}
                    placeholder={nameIsLoading ? 'AI is choosing a name for you…' : 'Give your diary a name'}
                    className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2.5 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-200 disabled:opacity-60"
                  />
                  <span className="flex min-h-5 items-center gap-2 text-xs text-stone-500" aria-live="polite">
                    {nameIsLoading ? (
                      <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-stone-300 border-t-stone-700" /> AI is choosing a name for you…</>
                    ) : nameWasEdited ? 'Your name, your choice. You can change it anytime.' : `A name idea for ${selectedTheme.name}. You can edit it.`}
                  </span>
                </div>

                <label className="grid gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-stone-700">
                    <KeyRound size={12} /> Choose a password
                  </span>
                  <input
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    type="password"
                    placeholder="At least 8 characters"
                    className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2.5 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-200"
                  />
                </label>

                {/* Recovery question — fixed preset list, not free text */}
                <label className="grid gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-stone-700">
                    <HelpCircle size={12} /> If you forget your password
                  </span>
                  <div className="relative">
                    <select
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      className="w-full appearance-none rounded-sm border border-stone-300 bg-white px-3 py-2.5 pr-8 font-serif text-base text-stone-700 outline-none transition-colors focus:border-stone-700 focus:ring-2 focus:ring-stone-200"
                    >
                      {RECOVERY_QUESTIONS.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-stone-400" />
                  </div>
                </label>

                <label className="grid gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-stone-700">
                    <Lock size={12} /> Recovery answer
                  </span>
                  <input
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    placeholder="Your answer"
                    className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2.5 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-200"
                  />
                </label>
              </div>

              {error && (
                <p className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {error}
                </p>
              )}
            </div>
          </div>
        </motion.div>

        {/* --- FOOTER --- */}
        <motion.footer
          variants={elementVariants}
          className="flex shrink-0 flex-col gap-4 border-t border-stone-950/5 pt-[clamp(0.6rem,1.6vh,1.25rem)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3 self-start rounded-full border border-stone-950/5 bg-white px-3 py-1.5 text-[11px] font-mono text-stone-500 shadow-inner">
            <span
              className="h-3 w-3 shrink-0 rounded-full border border-stone-950/10"
              style={{ background: coverBackground(selectedTheme) }}
            />
            <span className="uppercase tracking-widest">{selectedTheme.name} selected</span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCancel}
              className="rounded border border-stone-950/15 bg-white/70 px-5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-950/40 hover:bg-white"
            >
              Cancel
            </button>
            <motion.button
              type="button"
              onClick={create}
              disabled={busy || nameIsLoading}
              whileHover={{ scale: busy ? 1 : 1.02 }}
              whileTap={{ scale: busy ? 1 : 0.98 }}
              className="flex items-center justify-center gap-2 rounded-r-xl rounded-l-md border-2 border-stone-950/10 bg-[#3c3732] px-6 py-2.5 text-sm font-normal text-stone-50 shadow-xl transition-opacity disabled:cursor-progress disabled:opacity-70"
            >
              <Lock size={16} className="stroke-[1.5]" />
              {busy ? 'Making your diary…' : 'Create diary'}
            </motion.button>
          </div>
        </motion.footer>
      </div>
    </motion.section>
  );
}
