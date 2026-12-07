import { motion, type Variants } from 'framer-motion';
import { KeyRound, ShieldCheck, HelpCircle, ArrowLeft, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { hashSecret, randomSalt, unwrapDiaryDataKey, wrapDiaryDataKey } from '../crypto';
import { saveDiary } from '../db';
import { themes } from '../data';
import type { DiaryRecord } from '../types';

const TOPBAR_OFFSET = '4rem';

type RecoverDiaryProps = {
  diary: DiaryRecord;
  onCancel: () => void;
  onRecovered: (diary: DiaryRecord) => void;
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

export function RecoverDiary({ diary, onCancel, onRecovered }: RecoverDiaryProps) {
  const [answer, setAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [answerVerified, setAnswerVerified] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const theme = themes.find((item) => item.id === diary.themeId) ?? themes[0];

  const verifyAnswer = async () => {
    setBusy(true);
    setError('');
    const answerHash = await hashSecret(answer.trim().toLowerCase(), diary.recoverySalt);
    if (answerHash !== diary.recoveryHash) {
      setBusy(false);
      setError('Recovery answer did not match.');
      return;
    }
    setAnswerVerified(true);
    setBusy(false);
  };

  const recover = async () => {
    setBusy(true);
    setError('');
    if (newPassword.length < 8) {
      setBusy(false);
      setError('New password must be at least 8 characters.');
      return;
    }
    if (!diary.dataKeyWrappedByRecovery || !diary.recoveryWrapIv) {
      setBusy(false);
      setError('This older local diary cannot safely reset without its original password.');
      return;
    }
    const passwordSalt = randomSalt();
    const dataKey = await unwrapDiaryDataKey(
      diary.dataKeyWrappedByRecovery,
      diary.recoveryWrapIv,
      answer.trim().toLowerCase(),
      diary.recoverySalt,
    );
    const passwordWrapped = await wrapDiaryDataKey(dataKey, newPassword, passwordSalt);
    const updated = {
      ...diary,
      passwordSalt,
      passwordHash: await hashSecret(newPassword, passwordSalt),
      dataKeyWrappedByPassword: passwordWrapped.cipherText,
      passwordWrapIv: passwordWrapped.iv,
      updatedAt: new Date().toISOString(),
    };
    await saveDiary(updated);
    onRecovered(updated);
  };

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
                   gap-[clamp(0.75rem,2vh,1.5rem)] px-5 sm:px-6 md:px-10
                   py-[clamp(0.75rem,2.5vh,2rem)] lg:h-full lg:grid-rows-[auto_1fr_auto]"
      >
        {/* --- HEADER --- */}
        <motion.header variants={elementVariants} className="flex items-center gap-4">
          <div className="shrink-0 rounded-full border-4 border-[#e9e3d9] bg-white p-[clamp(0.5rem,1.4vh,0.75rem)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.05),0_10px_20px_rgba(0,0,0,0.1)]">
            <KeyRound size={22} className="stroke-[1.5] text-stone-700" />
          </div>
          <div className="space-y-1">
            <span className="text-sm text-stone-500">Password recovery</span>
            <h1 className="text-[clamp(1.35rem,2.8vh,2rem)] font-medium leading-tight tracking-tight text-stone-950">
              Set a new password.
            </h1>
          </div>
        </motion.header>

        {/* --- MIDDLE --- */}
        <motion.div variants={elementVariants} className="min-h-0 overflow-visible pr-0 lg:overflow-y-auto lg:pr-1">
          <div className="grid gap-[clamp(1.25rem,3vh,2.5rem)] lg:h-full lg:grid-cols-[minmax(0,1fr)_1.3fr] lg:items-center lg:gap-14">
            {/* LEFT: the book, shown ajar / re-keying to signal "in recovery" */}
            <div className="mx-auto w-full max-w-[clamp(11rem,26vh,17rem)] lg:mx-0">
              <div
                className="mc-cover relative flex h-[clamp(14rem,38vh,22rem)] w-full flex-col justify-between overflow-hidden rounded-l-md rounded-r-xl border-2 border-dashed border-white/40 p-[clamp(1rem,2.2vh,1.5rem)] text-white shadow-xl"
                style={{ backgroundColor: theme.accent }}
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-white/70">{theme.name} pattern</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/15">
                    <KeyRound size={14} className="stroke-[1.5]" />
                  </span>
                </div>
                <div className="mt-auto space-y-1">
                  <strong className="block truncate text-[clamp(1.1rem,2.6vh,1.75rem)] font-normal tracking-tight">{diary.name}</strong>
                  <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] text-white/70">
                    <ShieldAlert size={11} /> re-keying in progress
                  </span>
                </div>
                <KeyRound size={64} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.08]" />
              </div>
            </div>

            <div className="space-y-5 border border-stone-950/10 bg-white/70 p-4 sm:p-6">
              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-stone-600">
                  Answer your recovery question to set a new password for <strong className="font-medium text-stone-900">{diary.name}</strong>.
                </p>

                <label className="grid gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-stone-700">
                    <HelpCircle size={15} /> Recovery question
                  </span>
                  <span className="font-serif text-base text-stone-800">{diary.question}</span>
                  <input
                    autoFocus
                    aria-label="Answer to recovery question"
                    autoComplete="off"
                    name="diary-recovery-answer"
                    value={answer}
                    onChange={(event) => {
                      setAnswer(event.target.value);
                      setAnswerVerified(false);
                      setNewPassword('');
                    }}
                    placeholder="Your answer"
                    className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2.5 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-200"
                  />
                </label>

                {answerVerified && (
                  <>
                    <label className="grid gap-2">
                      <span className="flex items-center gap-2 text-sm font-medium text-stone-700">
                        <KeyRound size={15} /> New password
                      </span>
                      <input
                        type="password"
                        autoComplete="new-password"
                        name="new-diary-password"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2.5 font-serif text-base text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-200"
                      />
                    </label>

                    <p className="recovery-note flex items-start gap-2 border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-stone-700">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                      Recovery re-wraps the same local diary key with your new password, so existing encrypted pages remain readable.
                    </p>
                  </>
                )}

                {error && (
                  <p className="recovery-error border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</p>
                )}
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
            onClick={onCancel}
            className="flex items-center justify-center gap-2 rounded border border-stone-950/15 bg-white/70 px-5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-950/40 hover:bg-white sm:justify-start"
          >
            <ArrowLeft size={16} className="stroke-[1.5]" /> Cancel
          </button>

          <motion.button
            type="button"
            onClick={answerVerified ? recover : verifyAnswer}
            disabled={busy}
            whileHover={{ scale: busy ? 1 : 1.02 }}
            whileTap={{ scale: busy ? 1 : 0.98 }}
            className="flex items-center justify-center gap-2 rounded-r-xl rounded-l-md border-2 border-stone-950/10 bg-[#3c3732] px-6 py-2.5 text-sm font-normal text-stone-50 shadow-xl transition-opacity disabled:cursor-progress disabled:opacity-70"
          >
            <ShieldCheck size={16} className="stroke-[1.5]" />
            {busy ? 'Verifying…' : answerVerified ? 'Change password' : 'Check answer'}
          </motion.button>
        </motion.footer>
      </div>
    </motion.section>
  );
}
