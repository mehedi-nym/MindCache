import { motion } from 'framer-motion';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { hashSecret, randomSalt, unwrapDiaryDataKey, wrapDiaryDataKey } from '../crypto';
import { saveDiary } from '../db';
import type { DiaryRecord } from '../types';

type RecoverDiaryProps = {
  diary: DiaryRecord;
  onCancel: () => void;
  onRecovered: (diary: DiaryRecord) => void;
};

export function RecoverDiary({ diary, onCancel, onRecovered }: RecoverDiaryProps) {
  const [answer, setAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  const recover = async () => {
    const answerHash = await hashSecret(answer.trim().toLowerCase(), diary.recoverySalt);
    if (answerHash !== diary.recoveryHash) {
      setError('Recovery answer did not match.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (!diary.dataKeyWrappedByRecovery || !diary.recoveryWrapIv) {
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
    <motion.section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-10" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <div className="mc-panel p-8">
        <p className="mc-eyebrow">
          <KeyRound size={16} /> Recovery
        </p>
        <h1 className="mt-4 text-3xl font-semibold text-stone-950">Reset password</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-stone-600">Answer this local recovery question to set a new password for {diary.name}.</p>

        <div className="mt-8 grid gap-5">
          <label className="grid gap-3 text-sm font-medium text-stone-800">
            {diary.question}
            <input
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              className="mc-input"
            />
          </label>
          <label className="grid gap-3 text-sm font-medium text-stone-800">
            New password
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="mc-input"
            />
          </label>
        </div>

        <p className="mt-6 border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-stone-700">
          Recovery re-wraps the same local diary key with your new password, so existing encrypted pages remain readable.
        </p>

        {error && <p className="mt-4 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button className="mc-button" onClick={onCancel}>
            Cancel
          </button>
          <button className="mc-primary" onClick={recover}>
            Change password
          </button>
        </div>
      </div>
    </motion.section>
  );
}
