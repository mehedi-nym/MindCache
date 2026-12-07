import { motion, type Variants } from 'framer-motion';
import { KeyRound, Lock, ShieldCheck, ArrowLeft, HelpCircle } from 'lucide-react';
import { useState } from 'react';
import { deriveDiaryKey, hashSecret, unwrapDiaryDataKey } from '../crypto';
import { coverBackground, coverPatternOverlay, themes } from '../data';
import type { DiaryRecord } from '../types';

type UnlockDiaryProps = {
  diary: DiaryRecord;
  notice: string;
  onBack: () => void;
  onRecover: () => void;
  onUnlocked: (key: CryptoKey) => void;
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

export function UnlockDiary({ diary, notice, onBack, onRecover, onUnlocked }: UnlockDiaryProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const theme = themes.find((item) => item.id === diary.themeId) ?? themes[0];
  const textClass = theme.textColor === 'dark' ? 'text-stone-900' : 'text-white';
  const mutedTextClass = theme.textColor === 'dark' ? 'text-stone-700/70' : 'text-white/70';

  const unlock = async () => {
    setBusy(true);
    setError('');
    const hash = await hashSecret(password, diary.passwordSalt);
    if (hash !== diary.passwordHash) {
      setBusy(false);
      setError('That password does not unlock this diary.');
      return;
    }
    if (diary.dataKeyWrappedByPassword && diary.passwordWrapIv) {
      onUnlocked(await unwrapDiaryDataKey(diary.dataKeyWrappedByPassword, diary.passwordWrapIv, password, diary.passwordSalt));
      return;
    }
    onUnlocked(await deriveDiaryKey(password, diary.passwordSalt));
  };

  return (
    <motion.section
      className="fixed inset-x-0 bottom-0 w-full overflow-hidden bg-[#fbfaf6] text-stone-900 select-none"
      style={{ top: TOPBAR_OFFSET, height: `calc(100dvh - ${TOPBAR_OFFSET})` }}
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={sceneVariants}
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,#f7f6f0_0%,#eeeee7_100%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(41,37,36,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(41,37,36,0.035)_1px,transparent_1px)] [background-size:36px_36px]" />

      <div
        className="relative z-10 mx-auto grid h-full w-full max-w-5xl grid-rows-[auto_1fr_auto]
                   gap-[clamp(0.75rem,2vh,1.5rem)] px-5 sm:px-6 md:px-10
                   py-[clamp(0.75rem,2.5vh,2rem)]"
      >
        {/* --- HEADER --- */}
        <motion.header variants={elementVariants} className="flex items-center gap-4">
          <div className="shrink-0 rounded-full border-4 border-[#e9e3d9] bg-white p-[clamp(0.5rem,1.4vh,0.75rem)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.05),0_10px_20px_rgba(0,0,0,0.1)]">
            <ShieldCheck size={22} className="stroke-[1.5] text-stone-700" />
          </div>
          <div className="space-y-1">
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-stone-500">MINDCACHE GATE // SEALED VOLUME</span>
            <h1 className="text-[clamp(1.25rem,2.6vh,1.9rem)] font-light leading-tight tracking-tight text-stone-950">
              This cover stays shut until <span className="font-serif italic text-stone-600">you</span> say the word.
            </h1>
          </div>
        </motion.header>

        {/* --- MIDDLE --- */}
        <motion.div variants={elementVariants} className="min-h-0 overflow-y-auto pr-1">
          <div className="grid h-full items-center gap-[clamp(1.25rem,3vh,2.5rem)] lg:grid-cols-[minmax(0,1fr)_1.3fr] lg:gap-14">
            {/* LEFT: the physical diary object, now with its real cover design */}
            <div className="mx-auto w-full max-w-[clamp(11rem,26vh,17rem)] lg:mx-0">
              <div
                className={`mc-cover relative flex h-[clamp(14rem,38vh,22rem)] w-full flex-col justify-between overflow-hidden rounded-l-md rounded-r-xl border-2 border-black/10 p-[clamp(1rem,2.2vh,1.5rem)] shadow-xl ${textClass}`}
                style={{ background: coverBackground(theme) }}
              >
                {/* spine edge shading, matching the home shelf cards and create-diary swatches */}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-black/15" />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundImage: coverPatternOverlay(theme.pattern) }}
                />

                <div className="relative flex items-start justify-between">
                  <span className={`font-mono text-[10px] uppercase tracking-widest ${mutedTextClass}`}>{theme.name} pattern</span>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      theme.textColor === 'dark' ? 'bg-black/10' : 'bg-black/20'
                    }`}
                  >
                    <Lock size={14} className="stroke-[1.5]" />
                  </span>
                </div>
                <div className="relative mt-auto space-y-1">
                  <strong className="block truncate text-[clamp(1.1rem,2.6vh,1.75rem)] font-normal tracking-tight">{diary.name}</strong>
                  <span className={`block text-[10px] uppercase tracking-[0.25em] ${mutedTextClass}`}>{diary.entryCount} pages sealed</span>
                </div>
                <Lock size={64} className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.08]" />
              </div>
            </div>

            {/* RIGHT: aged-paper form panel, matching create-diary form */}
            <div className="relative space-y-5 border border-stone-950/5 bg-white/70 p-5 shadow-inner sm:p-6">
              <div className="absolute inset-y-5 left-6 w-[2px] border-l border-dashed bg-stone-950/10" />
              <div className="space-y-5 pl-8">
                <div>
                  <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-stone-400">
                    <Lock size={12} /> Protected diary
                  </p>
                  <h2 className="mt-1 text-[clamp(1.1rem,2.2vh,1.5rem)] font-normal tracking-tight text-stone-950">
                    {diary.name}
                  </h2>
                </div>

                {notice && (
                  <p className="border border-emerald-200 bg-emerald-50 px-4 py-3 font-serif text-sm italic text-emerald-800">
                    {notice}
                  </p>
                )}

                <label className="grid gap-2">
                  <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
                    <KeyRound size={12} /> Password
                  </span>
                  <input
                    autoFocus
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && !busy && unlock()}
                    className="w-full border-b border-stone-950/15 bg-transparent py-2 font-serif text-base text-stone-900 outline-none transition-colors focus:border-stone-950"
                  />
                </label>

                {error && (
                  <p className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</p>
                )}

                <button
                  type="button"
                  onClick={onRecover}
                  className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-stone-900"
                >
                  <HelpCircle size={12} /> Forgot the password?
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* --- FOOTER --- */}
        <motion.footer
          variants={elementVariants}
          className="flex shrink-0 flex-col-reverse gap-3 border-t border-stone-950/5 pt-[clamp(0.6rem,1.6vh,1.25rem)] sm:flex-row sm:items-center sm:justify-between"
        >
          <button
            type="button"
            onClick={onBack}
            className="flex items-center justify-center gap-2 rounded border border-stone-950/15 bg-white/70 px-5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-950/40 hover:bg-white sm:justify-start"
          >
            <ArrowLeft size={16} className="stroke-[1.5]" /> Back to shelf
          </button>

          <motion.button
            type="button"
            onClick={unlock}
            disabled={busy}
            whileHover={{ scale: busy ? 1 : 1.02 }}
            whileTap={{ scale: busy ? 1 : 0.98 }}
            className="flex items-center justify-center gap-2 rounded-r-xl rounded-l-md border-2 border-stone-950/10 bg-[#3c3732] px-6 py-2.5 text-sm font-normal text-stone-50 shadow-xl transition-opacity disabled:cursor-progress disabled:opacity-70"
          >
            <KeyRound size={16} className="stroke-[1.5]" />
            {busy ? 'Checking…' : 'Unlock'}
          </motion.button>
        </motion.footer>
      </div>
    </motion.section>
  );
}
