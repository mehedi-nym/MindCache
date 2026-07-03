import { motion, type Variants } from 'framer-motion';
import { Lock, Sparkles, Feather, ShieldCheck, KeyRound, HelpCircle } from 'lucide-react';
import { useState } from 'react';
import { createDiaryDataKey, hashSecret, randomId, randomSalt, wrapDiaryDataKey } from '../crypto';
import { saveDiary } from '../db';
import { themes } from '../data';
import type { DiaryRecord, ThemeId } from '../types';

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

export function CreateDiary({ onCancel, onCreated }: CreateDiaryProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [question, setQuestion] = useState('What place always makes you feel safe?');
  const [answer, setAnswer] = useState('');
  const [themeId, setThemeId] = useState<ThemeId>('classic');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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

  const selectedTheme = themes.find((t) => t.id === themeId) ?? themes[0];

  return (
    <motion.section
      className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#fbfaf6] text-stone-900 select-none"
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={sceneVariants}
    >
      {/* Same desk texture + lighting as the home scene, for continuity */}
      <div className="absolute inset-0 bg-[url('/img/desk-surface.jpg')] bg-cover bg-no-repeat opacity-60 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,transparent_0%,rgba(41,37,36,0.3)_100%)] pointer-events-none" />

      <div
        className="relative z-10 mx-auto grid h-full w-full max-w-5xl grid-rows-[auto_1fr_auto]
                   gap-[clamp(0.75rem,2vh,1.5rem)] px-5 sm:px-6 md:px-10
                   py-[clamp(0.75rem,2.5vh,2rem)]"
      >
        {/* --- HEADER: brass plaque, matches home --- */}
        <motion.header variants={elementVariants} className="flex items-center gap-4">
          <div className="shrink-0 rounded-full border-4 border-[#e9e3d9] bg-white p-[clamp(0.5rem,1.4vh,0.75rem)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.05),0_10px_20px_rgba(0,0,0,0.1)]">
            <ShieldCheck size={22} className="stroke-[1.5] text-stone-700" />
          </div>
          <div className="space-y-1">
            <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.3em] text-stone-500">
              <Sparkles size={12} /> MINDCACHE GATE // NEW COVER
            </span>
            <h1 className="text-[clamp(1.35rem,2.8vh,1.9rem)] font-light leading-tight tracking-tight text-stone-950">
              Bind a fresh <span className="font-serif italic text-stone-600">spine</span> to the shelf.
            </h1>
          </div>
        </motion.header>

        {/* --- MIDDLE: scrollable panel so the whole scene never overflows --- */}
        <motion.div
          variants={elementVariants}
          className="min-h-0 overflow-y-auto pr-1"
        >
          <div className="grid gap-[clamp(1rem,2.5vh,1.75rem)] lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-10">
            {/* LEFT: theme selection, presented as leather swatches */}
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-stone-400">Choose a cover pattern</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {themes.map((theme) => {
                  const active = themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setThemeId(theme.id)}
                      className={`group relative overflow-hidden rounded border p-4 text-left transition-all duration-200 ${
                        active
                          ? 'border-stone-950 bg-[#3c3732] text-white shadow-lg'
                          : 'border-stone-950/10 bg-[#fffdf8] text-stone-900 hover:border-stone-950/40 hover:shadow'
                      }`}
                    >
                      <div
                        className="mb-3 h-14 rounded-sm border border-stone-950/10"
                        style={{ backgroundColor: theme.accent }}
                      />
                      <strong className="block text-[15px] font-normal tracking-tight">{theme.name}</strong>
                      <small className={`mt-1 block text-xs ${active ? 'text-stone-300' : 'text-stone-500'}`}>
                        {theme.intent}
                      </small>
                      {active && (
                        <span className="absolute right-3 top-3 text-[9px] font-mono uppercase tracking-widest text-stone-300">
                          selected
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: the form, styled like a typewritten card on aged paper */}
            <div className="relative space-y-4 border border-stone-950/5 bg-white/70 p-5 shadow-inner sm:p-6">
              <div className="absolute inset-y-5 left-6 w-[2px] border-l border-dashed bg-stone-950/10" />
              <div className="space-y-4 pl-8">
                <label className="grid gap-2">
                  <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
                    <Feather size={12} /> Diary name
                  </span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Office reflections"
                    className="w-full border-b border-stone-950/15 bg-transparent py-2 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-950"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
                    <KeyRound size={12} /> Password
                  </span>
                  <input
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    type="password"
                    placeholder="At least 8 characters"
                    className="w-full border-b border-stone-950/15 bg-transparent py-2 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-950"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
                    <HelpCircle size={12} /> Recovery question
                  </span>
                  <input
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    className="w-full border-b border-stone-950/15 bg-transparent py-2 font-serif text-base italic text-stone-700 outline-none transition-colors focus:border-stone-950"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
                    <Lock size={12} /> Recovery answer
                  </span>
                  <input
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    placeholder="Stored as a local hash"
                    className="w-full border-b border-stone-950/15 bg-transparent py-2 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-950"
                  />
                </label>
              </div>

              {error && (
                <p className="ml-8 border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {error}
                </p>
              )}
            </div>
          </div>
        </motion.div>

        {/* --- FOOTER: preview chip + actions, pinned like the home footer --- */}
        <motion.footer
          variants={elementVariants}
          className="flex shrink-0 flex-col gap-4 border-t border-stone-950/5 pt-[clamp(0.6rem,1.6vh,1.25rem)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-3 self-start rounded-full border border-stone-950/5 bg-white px-3 py-1.5 text-[11px] font-mono text-stone-500 shadow-inner">
            <span
              className="h-3 w-3 rounded-full border border-stone-950/10"
              style={{ backgroundColor: selectedTheme.accent }}
            />
            <span className="uppercase tracking-widest">{selectedTheme.name} pattern selected</span>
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
              disabled={busy}
              whileHover={{ scale: busy ? 1 : 1.02 }}
              whileTap={{ scale: busy ? 1 : 0.98 }}
              className="flex items-center justify-center gap-2 rounded-r-xl rounded-l-md border-2 border-stone-950/10 bg-[#3c3732] px-6 py-2.5 text-sm font-normal text-stone-50 shadow-xl transition-opacity disabled:cursor-progress disabled:opacity-70"
            >
              <Lock size={16} className="stroke-[1.5]" />
              {busy ? 'Encrypting…' : 'Create locked diary'}
            </motion.button>
          </div>
        </motion.footer>
      </div>
    </motion.section>
  );
}