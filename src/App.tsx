import { AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CreateDiary } from './components/CreateDiary';
import { DiaryReader } from './components/DiaryReader';
import { HomeView } from './components/HomeView';
import { RecoverDiary } from './components/RecoverDiary';
import { Topbar } from './components/Topbar';
import { UnlockDiary } from './components/UnlockDiary';
import { listDiaries } from './db';
import type { DiaryRecord } from './types';

type Session = { diary: DiaryRecord; key: CryptoKey };
type Route =
  | { page: 'home' }
  | { page: 'create' }
  | { page: 'login'; slug: string }
  | { page: 'forgot'; slug: string }
  | { page: 'diary'; slug: string };

const slugifyDiaryName = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'diary';

const diaryPath = (diary: DiaryRecord, suffix = '') =>
  `/diary/${slugifyDiaryName(diary.name)}${suffix}`;

const parseRoute = (pathname: string): Route => {
  const parts = pathname.split('/').filter(Boolean);

  if (parts.length === 0 || parts[0] === 'home') return { page: 'home' };
  if (parts[0] === 'create') return { page: 'create' };
  if (parts[0] === 'diary' && parts[1]) {
    if (parts[2] === 'login') return { page: 'login', slug: parts[1] };
    if (parts[2] === 'forgot') return { page: 'forgot', slug: parts[1] };
    return { page: 'diary', slug: parts[1] };
  }

  return { page: 'home' };
};

function MissingDiaryPage({ onHome }: { onHome: () => void }) {
  return (
    <section className="mc-shell">
      <div className="mc-panel max-w-xl p-8">
        <p className="mc-eyebrow">Missing diary</p>
        <h1 className="mt-4 text-3xl font-semibold text-stone-950">This diary URL does not match a local diary.</h1>
        <p className="mt-4 text-sm leading-7 text-stone-600">
          Diary pages are local to this browser, so the diary needs to exist on this device before the URL can open.
        </p>
        <button className="mc-primary mt-6" onClick={onHome}>
          Back home
        </button>
      </div>
    </section>
  );
}

function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));
  const [diaries, setDiaries] = useState<DiaryRecord[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('mindcache:color-mode') === 'dark';
    } catch {
      return false;
    }
  });

  const refresh = async () => setDiaries(await listDiaries());
  const selectedDiary =
    'slug' in route
      ? diaries.find((diary) => slugifyDiaryName(diary.name) === route.slug) ?? null
      : null;

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(parseRoute(window.location.pathname));
  };

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    const mode = darkMode ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
    try {
      localStorage.setItem('mindcache:color-mode', mode);
    } catch {
      // Keep the selected theme for this session when storage is unavailable.
    }
  }, [darkMode]);

  useEffect(() => {
    const syncRoute = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  const returnHome = async () => {
    setSession(null);
    navigate('/');
    await refresh();
  };

  useEffect(() => {
    if (route.page === 'diary' && selectedDiary && session?.diary.id !== selectedDiary.id) {
      navigate(diaryPath(selectedDiary, '/login'));
    }
  }, [route, selectedDiary, session]);

  return (
    <main>
      <Topbar
        onHome={returnHome}
        onCreate={() => {
          setNotice('');
          navigate('/create');
        }}
        isInsideDiary={route.page === 'diary'}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((current) => !current)}
      />

      <AnimatePresence mode="wait">
        {route.page === 'home' && (
          <HomeView
            diaries={diaries}
            onCreate={() => navigate('/create')}
            onOpen={(diary) => {
              setNotice('');
              navigate(diaryPath(diary, '/login'));
            }}
          />
        )}

        {route.page === 'create' && (
          <CreateDiary
            onCancel={() => navigate('/')}
            onCreated={async (diary, key) => {
              await refresh();
              setSession({ diary, key });
              setNotice('Diary created and unlocked locally.');
              navigate(diaryPath(diary));
            }}
          />
        )}

        {route.page === 'login' && selectedDiary && (
          <UnlockDiary
            diary={selectedDiary}
            notice={notice}
            onBack={() => navigate('/')}
            onRecover={() => navigate(diaryPath(selectedDiary, '/forgot'))}
            onUnlocked={(key) => {
              setSession({ diary: selectedDiary, key });
              setNotice('');
              navigate(diaryPath(selectedDiary));
            }}
          />
        )}

        {route.page === 'forgot' && selectedDiary && (
          <RecoverDiary
            diary={selectedDiary}
            onCancel={() => navigate(diaryPath(selectedDiary, '/login'))}
            onRecovered={async (updated) => {
              await refresh();
              setNotice('Password changed. Unlock with the new password.');
              navigate(diaryPath(updated, '/login'));
            }}
          />
        )}

        {route.page === 'diary' && selectedDiary && session?.diary.id === selectedDiary.id && (
          <DiaryReader key={session.diary.id} session={session} onExit={returnHome} isDarkMode={darkMode} />
        )}

        {'slug' in route && diaries.length > 0 && !selectedDiary && (
          <MissingDiaryPage onHome={returnHome} />
        )}
      </AnimatePresence>
    </main>
  );
}

export default App;
