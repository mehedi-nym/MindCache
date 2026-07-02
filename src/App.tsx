import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Download,
  FileSignature,
  Home,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  createDiaryDataKey,
  decryptEntry,
  deriveDiaryKey,
  encryptEntry,
  hashSecret,
  randomId,
  randomSalt,
  unwrapDiaryDataKey,
  wrapDiaryDataKey,
} from './crypto';
import { getEntry, getEntryDates, listDiaries, saveDiary, saveEntry } from './db';
import { prettyDate, shiftDate, stampLabels, themes, todayKey } from './data';
import type { DiaryEntry, DiaryRecord, StampType, ThemeId } from './types';

type View = 'home' | 'create' | 'unlock' | 'recover' | 'reader';
type Session = { diary: DiaryRecord; key: CryptoKey };

const emptyEntry: DiaryEntry = { body: '', stamp: 'sealed' };

function App() {
  const [view, setView] = useState<View>('home');
  const [diaries, setDiaries] = useState<DiaryRecord[]>([]);
  const [selectedDiary, setSelectedDiary] = useState<DiaryRecord | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState('');

  const refresh = async () => setDiaries(await listDiaries());

  useEffect(() => {
    void refresh();
  }, []);

  const openUnlock = (diary: DiaryRecord) => {
    setSelectedDiary(diary);
    setNotice('');
    setView('unlock');
  };

  const returnHome = async () => {
    setSession(null);
    setSelectedDiary(null);
    setView('home');
    await refresh();
  };

  return (
    <main>
      <Topbar
        onHome={returnHome}
        onCreate={() => {
          setNotice('');
          setView('create');
        }}
        isInsideDiary={view === 'reader'}
      />

      <AnimatePresence mode="wait">
        {view === 'home' && (
          <HomeView
            diaries={diaries}
            onCreate={() => setView('create')}
            onOpen={openUnlock}
          />
        )}

        {view === 'create' && (
          <CreateDiary
            onCancel={() => setView('home')}
            onCreated={async (diary, key) => {
              await refresh();
              setSession({ diary, key });
              setSelectedDiary(diary);
              setNotice('Diary created and unlocked locally.');
              setView('reader');
            }}
          />
        )}

        {view === 'unlock' && selectedDiary && (
          <UnlockDiary
            diary={selectedDiary}
            notice={notice}
            onBack={() => setView('home')}
            onRecover={() => setView('recover')}
            onUnlocked={(key) => {
              setSession({ diary: selectedDiary, key });
              setNotice('');
              setView('reader');
            }}
          />
        )}

        {view === 'recover' && selectedDiary && (
          <RecoverDiary
            diary={selectedDiary}
            onCancel={() => setView('unlock')}
            onRecovered={async (updated) => {
              setSelectedDiary(updated);
              await refresh();
              setNotice('Password changed. Unlock with the new password.');
              setView('unlock');
            }}
          />
        )}

        {view === 'reader' && session && (
          <DiaryReader
            key={session.diary.id}
            session={session}
            onExit={returnHome}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

function Topbar({
  onHome,
  onCreate,
  isInsideDiary,
}: {
  onHome: () => void;
  onCreate: () => void;
  isInsideDiary: boolean;
}) {
  return (
    <header className="topbar">
      <button className="brand" onClick={onHome} aria-label="MindCache home">
        <span className="brand-mark"><BookOpen size={20} /></span>
        <span>
          <strong>MindCache</strong>
          <small>local-first encrypted diary</small>
        </span>
      </button>
      <nav>
        <button className="icon-button" onClick={onHome} title="Home">
          <Home size={18} />
        </button>
        {!isInsideDiary && (
          <button className="primary-action" onClick={onCreate}>
            <Plus size={18} /> New diary
          </button>
        )}
      </nav>
    </header>
  );
}

function HomeView({
  diaries,
  onCreate,
  onOpen,
}: {
  diaries: DiaryRecord[];
  onCreate: () => void;
  onOpen: (diary: DiaryRecord) => void;
}) {
  return (
    <motion.section className="home-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow"><ShieldCheck size={16} /> Written here, kept here</p>
          <h1>A quiet room for the versions of you that need a page.</h1>
          <p>
            MindCache keeps separate password-protected diaries on this device first. Make one for work,
            one for love, one for the thoughts that only make sense after midnight.
          </p>
          <div className="hero-actions">
            <button className="primary-action large" onClick={onCreate}>
              <Plus size={20} /> Open a blank cover
            </button>
            <span><Lock size={16} /> Local encrypted cache. Optional cloud backup later.</span>
          </div>
          <div className="quiet-proof">
            <span>Private by default</span>
            <span>No account required</span>
            <span>Multiple lives, multiple diaries</span>
          </div>
        </div>
        <div className="hero-book" aria-hidden="true">
          <div className="book-cover cover-love">
            <span>MindCache</span>
            <strong>Rose Letters</strong>
          </div>
          <div className="paper-peek" />
        </div>
      </section>

      <section className="warning-strip">
        <ShieldCheck size={18} />
        <span>
          Local-first means this browser is the vault. If you clear site data or lose this device, local-only
          diaries can disappear. Cloud sync should stay optional and encrypted before upload.
        </span>
      </section>

      <section className="home-lower">
        <div className="shelf-column">
          <section className="shelf-head">
            <div>
              <p className="eyebrow">The shelf</p>
              <h2>{diaries.length ? 'Pick up where you left yourself.' : 'Start with one locked cover.'}</h2>
            </div>
            <button className="secondary-action" onClick={onCreate}>
              <Plus size={18} /> Add diary
            </button>
          </section>

          <section className="diary-shelf">
            {diaries.map((diary) => {
              const theme = themes.find((item) => item.id === diary.themeId) ?? themes[0];
              return (
                <button className="diary-card" key={diary.id} onClick={() => onOpen(diary)}>
                  <span className={clsx('mini-cover', theme.coverClass)}>
                    <Lock size={18} />
                  </span>
                  <strong>{diary.name}</strong>
                  <small>{theme.name} · {diary.entryCount} pages</small>
                  <span className="open-line">Unlock this cover</span>
                </button>
              );
            })}
            {!diaries.length && (
              <button className="empty-card" onClick={onCreate}>
                <Plus size={28} />
                <strong>Create your first private shelf item</strong>
                <span>Theme, password, recovery question, then today gets a page.</span>
              </button>
            )}
          </section>
        </div>

        <aside className="ritual-panel">
          <p className="eyebrow"><Sparkles size={16} /> Small rituals</p>
          <div>
            <strong>Date travels with every page.</strong>
            <span>Move backward and forward through days like turning paper.</span>
          </div>
          <div>
            <strong>Seal it when it matters.</strong>
            <span>Add a timestamp, stamp style, and your uploaded signature.</span>
          </div>
          <div>
            <strong>Keep cloud as a choice.</strong>
            <span>Sync can come later without making privacy feel like an afterthought.</span>
          </div>
        </aside>
      </section>

      <section className="sync-panel">
        <Cloud size={22} />
        <div>
          <h3>Cloud backup belongs behind a consent switch.</h3>
          <p>
            For production, upload only encrypted diary payloads. Firebase Auth + Firestore is the easiest first path;
            Supabase can work too, but inactive free projects can pause.
          </p>
        </div>
      </section>
    </motion.section>
  );
}

function CreateDiary({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (diary: DiaryRecord, key: CryptoKey) => void;
}) {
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

  return (
    <motion.section className="form-page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <div className="form-card">
        <p className="eyebrow"><Sparkles size={16} /> Theme first</p>
        <h1>Create a diary</h1>
        <div className="theme-grid">
          {themes.map((theme) => (
            <button
              className={clsx('theme-choice', themeId === theme.id && 'active')}
              key={theme.id}
              onClick={() => setThemeId(theme.id)}
              type="button"
            >
              <span className={clsx('theme-cover', theme.coverClass)} />
              <strong>{theme.name}</strong>
              <small>{theme.intent}</small>
            </button>
          ))}
        </div>
        <label>
          Diary name
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Office reflections" />
        </label>
        <label>
          Password
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="At least 8 characters" />
        </label>
        <label>
          Recovery question
          <input value={question} onChange={(event) => setQuestion(event.target.value)} />
        </label>
        <label>
          Recovery answer
          <input value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Stored as a local hash" />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="secondary-action" onClick={onCancel}>Cancel</button>
          <button className="primary-action" onClick={create} disabled={busy}>
            <Lock size={18} /> {busy ? 'Encrypting...' : 'Create locked diary'}
          </button>
        </div>
      </div>
    </motion.section>
  );
}

function UnlockDiary({
  diary,
  notice,
  onBack,
  onRecover,
  onUnlocked,
}: {
  diary: DiaryRecord;
  notice: string;
  onBack: () => void;
  onRecover: () => void;
  onUnlocked: (key: CryptoKey) => void;
}) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const theme = themes.find((item) => item.id === diary.themeId) ?? themes[0];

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
    <motion.section className="unlock-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="unlock-book">
        <div className={clsx('book-cover', theme.coverClass)}>
          <span>{theme.name}</span>
          <strong>{diary.name}</strong>
        </div>
      </div>
      <div className="unlock-card">
        <p className="eyebrow"><Lock size={16} /> Protected diary</p>
        <h1>{diary.name}</h1>
        {notice && <p className="success">{notice}</p>}
        <label>
          Password
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoFocus />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="secondary-action" onClick={onBack}>Back</button>
          <button className="ghost-action" onClick={onRecover}>Forgot?</button>
          <button className="primary-action" onClick={unlock} disabled={busy}>
            <KeyRound size={18} /> {busy ? 'Checking...' : 'Unlock'}
          </button>
        </div>
      </div>
    </motion.section>
  );
}

function RecoverDiary({
  diary,
  onCancel,
  onRecovered,
}: {
  diary: DiaryRecord;
  onCancel: () => void;
  onRecovered: (diary: DiaryRecord) => void;
}) {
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
    <motion.section className="form-page" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <div className="form-card compact">
        <p className="eyebrow"><KeyRound size={16} /> Recovery</p>
        <h1>Reset password</h1>
        <p className="plain-note">Answer this local recovery question to set a new password for {diary.name}.</p>
        <label>
          {diary.question}
          <input value={answer} onChange={(event) => setAnswer(event.target.value)} />
        </label>
        <label>
          New password
          <input value={newPassword} onChange={(event) => setNewPassword(event.target.value)} type="password" />
        </label>
        <p className="warning-text">
          Recovery re-wraps the same local diary key with your new password, so existing encrypted pages remain readable.
        </p>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="secondary-action" onClick={onCancel}>Cancel</button>
          <button className="primary-action" onClick={recover}>Change password</button>
        </div>
      </div>
    </motion.section>
  );
}

function DiaryReader({ session, onExit }: { session: Session; onExit: () => void }) {
  const { diary, key } = session;
  const [date, setDate] = useState(todayKey());
  const [entry, setEntry] = useState<DiaryEntry>(emptyEntry);
  const [savedAt, setSavedAt] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [direction, setDirection] = useState(1);
  const [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const theme = themes.find((item) => item.id === diary.themeId) ?? themes[0];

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
  };

  const move = (amount: number) => {
    setDirection(amount);
    setDate((current) => shiftDate(current, amount));
  };

  const addTimestamp = () => {
    const stampTime = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date());
    setEntry((current) => ({ ...current, timestamp: stampTime }));
  };

  const uploadSignature = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setEntry((current) => ({ ...current, signature: String(reader.result) }));
    reader.readAsDataURL(file);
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

  return (
    <motion.section className="reader-shell" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <aside className="reader-sidebar">
        <div className={clsx('side-cover', theme.coverClass)}>
          <strong>{diary.name}</strong>
          <span>{theme.name}</span>
        </div>
        <button className="secondary-action full" onClick={onExit}>
          <LogOut size={18} /> Lock and exit
        </button>
        <button className="secondary-action full" onClick={exportLocal}>
          <Download size={18} /> Export manifest
        </button>
        <div className="local-card">
          <ShieldCheck size={18} />
          <p>This page is encrypted before it is saved into IndexedDB on this device.</p>
        </div>
        <div className="date-list">
          <strong>Written dates</strong>
          {dates.length ? dates.slice(-8).reverse().map((writtenDate) => (
            <button key={writtenDate} onClick={() => setDate(writtenDate)} className={writtenDate === date ? 'active' : ''}>
              {writtenDate}
            </button>
          )) : <small>No saved pages yet</small>}
        </div>
      </aside>

      <section className="book-stage">
        <div className="reader-toolbar">
          <button className="icon-button" onClick={() => move(-1)} title="Previous date">
            <ChevronLeft size={20} />
          </button>
          <div className="date-title">
            <CalendarDays size={18} />
            <span>{prettyDate(date)}</span>
          </div>
          <button className="icon-button" onClick={() => move(1)} title="Next date">
            <ChevronRight size={20} />
          </button>
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.article
            className={clsx('diary-page', theme.pageClass)}
            key={date}
            custom={direction}
            initial={{ opacity: 0, rotateY: direction > 0 ? -24 : 24, x: direction > 0 ? 48 : -48 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            exit={{ opacity: 0, rotateY: direction > 0 ? 24 : -24, x: direction > 0 ? -48 : 48 }}
            transition={{ duration: 0.38, ease: 'easeOut' }}
          >
            <textarea
              value={entry.body}
              onChange={(event) => setEntry((current) => ({ ...current, body: event.target.value }))}
              placeholder="Write what you need to remember..."
            />
            <div className="page-footer">
              <div className={clsx('stamp', `stamp-${entry.stamp ?? 'sealed'}`)}>
                {stampLabels[entry.stamp ?? 'sealed']}
              </div>
              <div className="signature-box">
                {entry.timestamp && <span>{entry.timestamp}</span>}
                {entry.signature ? <img src={entry.signature} alt="Uploaded signature" /> : <small>No signature</small>}
              </div>
            </div>
          </motion.article>
        </AnimatePresence>

        <div className="writer-tools">
          <button className="primary-action" onClick={() => save()}>
            <Save size={18} /> Save encrypted
          </button>
          <button className="secondary-action" onClick={addTimestamp}>
            <CalendarDays size={18} /> Timestamp
          </button>
          <button className="secondary-action" onClick={() => fileRef.current?.click()}>
            <Upload size={18} /> Signature
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => uploadSignature(event.target.files?.[0])} />
          <label className="stamp-select">
            <FileSignature size={18} />
            <select
              value={entry.stamp ?? 'sealed'}
              onChange={(event) => setEntry((current) => ({ ...current, stamp: event.target.value as StampType }))}
            >
              {Object.entries(stampLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <span className="tool-status">{status || `${wordCount} words${savedAt ? ` · saved ${savedAt}` : ''}`}</span>
        </div>
      </section>
    </motion.section>
  );
}

export default App;
