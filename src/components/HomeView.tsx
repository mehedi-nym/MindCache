import { motion, type Variants } from 'framer-motion';
import { Lock, Plus, ShieldCheck, CornerDownRight, WifiOff, Fingerprint, CalendarDays, Feather } from 'lucide-react';
import { coverBackground, coverPatternOverlay, themes } from '../data';
import type { DiaryRecord } from '../types';

type HomeViewProps = {
  diaries: DiaryRecord[];
  onCreate: () => void;
  onOpen: (diary: DiaryRecord) => void;
};

const sceneVariants: Variants = {
  hidden: { opacity: 0, scale: 1.05 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1], staggerChildren: 0.15 },
  },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.6 } },
};
const elementVariants: Variants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.25, 0.1, 0.25, 1] } },
};

// Height of the sticky Topbar (min-h-16 = 4rem). The scene sits below it instead of under it.
const TOPBAR_OFFSET = '4rem';

export function HomeView({ diaries, onCreate, onOpen }: HomeViewProps) {
  return (
    <motion.section
      className="fixed inset-x-0 bottom-0 w-full overflow-hidden bg-[#fbfaf6] text-stone-900 select-none"
      style={{ top: TOPBAR_OFFSET, height: `calc(100dvh - ${TOPBAR_OFFSET})` }}
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={sceneVariants}
    >
      <div className="absolute inset-0 bg-[url('/img/desk-surface.jpg')] bg-cover bg-no-repeat opacity-60 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,transparent_0%,rgba(41,37,36,0.3)_100%)] pointer-events-none" />

      <main
        className="relative z-10 mx-auto grid h-full w-full max-w-7xl
                   grid-rows-[auto_1fr_auto]
                   gap-[clamp(0.75rem,2vh,2rem)]
                   px-5 sm:px-6 md:px-12
                   py-[clamp(0.75rem,2.5vh,2.5rem)]
                   lg:grid-cols-[2fr_1fr] lg:items-center lg:gap-x-16"
      >
        {/* === LEFT SIDE === */}
        <div className="flex flex-col justify-center gap-[clamp(0.6rem,2vh,3rem)] lg:col-start-1 lg:row-start-1 lg:row-span-3 lg:h-full">
          <motion.header variants={elementVariants} className="flex items-center gap-4">
            <div className="shrink-0 rounded-full border-4 border-[#e9e3d9] bg-white p-[clamp(0.5rem,1.4vh,0.75rem)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.05),0_10px_20px_rgba(0,0,0,0.1)]">
              <ShieldCheck size={22} className="stroke-[1.5] text-stone-700" />
            </div>
            <div className="space-y-1">
              <span className="font-mono text-xs uppercase tracking-[0.3em] text-stone-500">MINDCACHE GATE</span>
              <h1 className="text-[clamp(1.25rem,2.6vh,1.875rem)] font-light leading-tight tracking-tight text-stone-950">
                An intimate refuge for the parts of <span className="font-serif italic text-stone-600">you</span> that must not be erased.
              </h1>
            </div>
          </motion.header>

          <motion.div
            variants={elementVariants}
            className="relative max-w-xl border border-stone-950/5 bg-white/70 p-[clamp(0.75rem,2vh,1.5rem)] shadow-inner"
          >
            <div className="absolute inset-y-4 left-6 w-[2px] border-l border-dashed bg-stone-950/10" />
            <p className="ml-8 font-serif text-[clamp(0.8rem,1.7vh,1rem)] font-light italic leading-relaxed text-stone-700">
              Cultivate isolated, password-locked diaries stored natively on this device. Create one for corporate survival, one for midnight epiphanies, one for love, or for any life that requires containment.
            </p>
          </motion.div>

          <motion.div variants={elementVariants} className="group relative mx-auto w-full max-w-[clamp(11rem,26vh,20rem)] lg:mx-0 lg:ml-auto">
            <motion.button
              onClick={onCreate}
              whileHover={{ scale: 1.02, rotate: -0.5, boxShadow: '0 30px 60px rgba(0,0,0,0.15)' }}
              whileTap={{ scale: 0.98 }}
              className="relative flex h-[clamp(9rem,30vh,22rem)] w-full flex-col justify-between overflow-hidden rounded-l-md rounded-r-xl border-2 border-stone-950/10 bg-[#3c3732] p-[clamp(0.75rem,1.8vh,1.5rem)] shadow-xl"
            >
              <div className="flex items-start justify-between">
                <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">MC // Node 1</span>
                <Feather size={18} className="stroke-[1] text-stone-300" />
              </div>
              <div className="mt-auto space-y-1">
                <h2 className="text-[clamp(1rem,2.4vh,1.875rem)] font-normal text-stone-50 transition-colors group-hover:text-stone-200">
                  Begin a fresh spine
                </h2>
                <span className="block text-[10px] uppercase tracking-[0.25em] text-stone-400">UNLOCK A COVER</span>
              </div>
              <Plus size={28} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-stone-200 opacity-10 transition-opacity group-hover:opacity-30" />
            </motion.button>
            <div className="absolute -left-12 bottom-6 hidden font-mono text-[10px] uppercase tracking-widest text-stone-500 [writing-mode:vertical-rl] lg:block">
              INITIATE CACHE
            </div>
          </motion.div>
        </div>

        {/* === RIGHT SIDE === */}
        <div className="flex min-h-0 flex-col gap-[clamp(0.5rem,1.8vh,2.5rem)] lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:h-full lg:justify-center">
          <motion.div variants={elementVariants} className="shrink-0">
            <p className="font-mono text-xs uppercase tracking-widest text-stone-400">The Library</p>
            <h3 className="mt-1 text-[clamp(1rem,2vh,1.25rem)] font-normal tracking-tight text-stone-950">
              {diaries.length ? 'Pick up exactly where you left yourself' : 'Your shelf is currently bare'}
            </h3>
          </motion.div>

          {/* Only this list scrolls internally — a safety valve for many diaries,
              the page itself never does. */}
          <motion.div
            variants={elementVariants}
            className="grid min-h-0 flex-1 auto-rows-min grid-cols-1 gap-[clamp(0.5rem,1.5vh,1.25rem)] overflow-y-auto pr-1 sm:grid-cols-2"
          >
            {diaries.map((diary, index) => {
              const theme = themes.find((t) => t.id === diary.themeId) ?? themes[0];
              const textClass = theme.textColor === 'dark' ? 'text-stone-900' : 'text-white';
              const mutedTextClass = theme.textColor === 'dark' ? 'text-stone-700/70' : 'text-white/70';
              return (
                <motion.button
                  key={diary.id}
                  onClick={() => onOpen(diary)}
                  whileHover={{ y: -3 }}
                  className={`group relative flex min-h-[clamp(7rem,18vh,10rem)] flex-col justify-between overflow-hidden rounded-l-[3px] rounded-r-lg border-2 border-black/10 p-4 text-left shadow-md transition-all duration-200 hover:shadow-lg ${textClass}`}
                  style={{ background: coverBackground(theme) }}
                >
                  {/* spine edge shading, same as the create-diary swatches */}
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-black/15" />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundImage: coverPatternOverlay(theme.pattern) }}
                  />

                  <div className="relative flex items-start justify-between">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        theme.textColor === 'dark' ? 'bg-black/10' : 'bg-black/20'
                      }`}
                    >
                      <Lock size={13} className="stroke-[1.5]" />
                    </span>
                    <span className="rounded bg-black/15 px-2 py-0.5 font-mono text-[10px] tracking-wider opacity-90">
                      VOL // 0{index + 1}
                    </span>
                  </div>

                  <div className="relative mt-4 space-y-1">
                    <strong className="block truncate text-[clamp(0.95rem,2vh,1.25rem)] font-normal tracking-tight">{diary.name}</strong>
                    <span className={`block text-[11px] uppercase tracking-widest ${mutedTextClass}`}>{theme.name} pattern</span>
                  </div>

                  <div className={`relative mt-3 flex items-center justify-between border-t pt-3 text-xs ${theme.textColor === 'dark' ? 'border-black/10' : 'border-white/15'} ${mutedTextClass}`}>
                    <span>{diary.entryCount} PAGES</span>
                    <CornerDownRight size={14} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>

                  <Feather size={40} className="pointer-events-none absolute -bottom-2 -right-2 opacity-[0.08]" />
                </motion.button>
              );
            })}

            {!diaries.length && (
              <motion.button
                onClick={onCreate}
                whileHover={{ boxShadow: '0 10px 20px rgba(0,0,0,0.1)' }}
                className="col-span-full flex min-h-[clamp(8rem,20vh,12rem)] flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-stone-200 bg-white/50 p-4 text-center text-stone-600 transition-all duration-300 hover:border-stone-400 hover:bg-white"
              >
                <Fingerprint size={26} className="text-stone-300" />
                <div className="max-w-xs space-y-1 px-4">
                  <strong className="block text-sm font-medium text-stone-900 sm:text-base">Initialize Identity Node</strong>
                  <span className="block text-xs text-stone-500">Define unique cover, physical theme, and cryptographic password to lock away today's record.</span>
                </div>
              </motion.button>
            )}
          </motion.div>

          <motion.div variants={elementVariants} className="shrink-0 space-y-2 border-t border-stone-950/5 pt-[clamp(0.5rem,1.5vh,2rem)]">
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-stone-400">Tactile Protocols</div>
            <div className="grid gap-1.5 font-serif text-[12px] italic leading-relaxed text-stone-600 sm:grid-cols-1">
              <span className="flex items-center gap-3"><CalendarDays size={13} className="shrink-0 text-stone-400" /> Date travels with every page</span>
              <span className="flex items-center gap-3"><Feather size={13} className="shrink-0 text-stone-400" /> Seal it when it matters</span>
              <span className="flex items-center gap-3"><WifiOff size={13} className="shrink-0 text-stone-400" /> Keep cloud as a choice</span>
            </div>
          </motion.div>
        </div>

        {/* --- FOOTER (row 3) --- */}
        <footer className="col-span-full flex shrink-0 flex-col justify-between gap-2 border-t border-stone-950/5 pt-[clamp(0.4rem,1.2vh,1rem)] font-mono text-[11px] text-stone-500 md:flex-row md:items-center md:gap-6">
          <div className="max-w-2xl font-sans text-[11px] italic leading-relaxed text-stone-600 sm:text-[12px]">
            <b className="font-mono text-[10px] uppercase text-stone-950 sm:text-xs">Vault Warning:</b> Browser-only caches disappear completely if application data is cleared. Consider Cloud Backup protocols only behind an explicit consent switch.
          </div>
          <div className="flex shrink-0 items-center gap-3 self-start rounded-full border border-stone-950/5 bg-white px-3 py-1 text-[10px] shadow-inner md:self-auto">
            <WifiOff size={13} className="text-emerald-500" />
            <span>OFFLINE LOCAL MODE :: INDEXEDDB ACTIVE</span>
          </div>
        </footer>
      </main>
    </motion.section>
  );
}