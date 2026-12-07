import { motion, type Variants } from 'framer-motion';
import { Lock, Plus, CornerDownRight, WifiOff, Fingerprint } from 'lucide-react';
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
      className="fixed inset-x-0 bottom-0 w-full overflow-y-auto bg-[#f7f6f0] text-stone-900 select-none lg:overflow-hidden"
      style={{ top: TOPBAR_OFFSET, height: `calc(100dvh - ${TOPBAR_OFFSET})` }}
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={sceneVariants}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_15%,rgba(255,255,255,0.9),transparent_48%),linear-gradient(135deg,#f7f6f0_0%,#eeeee7_100%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(41,37,36,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(41,37,36,0.035)_1px,transparent_1px)] [background-size:36px_36px]" />

      <main
        className="relative z-10 mx-auto grid min-h-full w-full max-w-7xl
                   grid-rows-[auto_auto_auto]
                   gap-[clamp(0.75rem,2vh,2rem)]
                   px-5 sm:px-6 md:px-12
                   py-[clamp(0.75rem,2.5vh,2.5rem)]
                   lg:h-full lg:grid-cols-[1.15fr_0.85fr] lg:grid-rows-1 lg:items-center lg:gap-x-16"
      >
        {/* === LEFT SIDE === */}
        <div className="flex flex-col justify-center gap-[clamp(0.6rem,2vh,3rem)] lg:col-start-1 lg:row-start-1 lg:row-span-3 lg:h-full">
          <motion.header variants={elementVariants} className="flex items-center gap-4">
            <div className="shrink-0 rounded-full border-4 border-[#e9e3d9] bg-white p-[clamp(0.5rem,1.4vh,0.75rem)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.05),0_10px_20px_rgba(0,0,0,0.1)]">
              <span className="font-serif text-lg text-stone-600">m</span>
            </div>
            <div className="space-y-1">
              <span className="text-sm text-stone-500">A little space for your own thoughts</span>
              <h1 className="text-[clamp(1.5rem,4vh,3.25rem)] font-medium leading-[1.08] tracking-tight text-stone-950">
                A quiet place to keep <span className="font-serif font-normal italic text-stone-600">your words.</span>
              </h1>
            </div>
          </motion.header>

          <motion.div
            variants={elementVariants}
            className="relative max-w-xl border border-stone-950/5 bg-white/70 p-[clamp(0.75rem,2vh,1.5rem)] shadow-inner"
          >
            <div className="absolute inset-y-4 left-6 w-[2px] border-l border-dashed bg-stone-950/10" />
              <p className="ml-8 text-sm leading-relaxed text-stone-700">
              Keep different parts of life in their own diaries. Each one has a password, and stays on this device.
            </p>
          </motion.div>

          <motion.div variants={elementVariants} className="w-full lg:w-auto">
            <motion.button
              onClick={onCreate}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-stone-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-700 lg:w-auto"
            >
              <Plus size={17} />
              <span>Create a diary</span>
            </motion.button>
          </motion.div>
        </div>

        {/* === RIGHT SIDE === */}
        <div className="flex min-h-0 flex-col gap-[clamp(0.5rem,1.8vh,2.5rem)] lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:h-full lg:justify-center">
          <motion.div variants={elementVariants} className="shrink-0">
            <p className="text-sm text-stone-500">Your diaries</p>
            <h3 className="mt-1 text-[clamp(1rem,2vh,1.25rem)] font-normal tracking-tight text-stone-950">
              {diaries.length ? 'Pick up where you left off' : 'A shelf with room to begin'}
            </h3>
          </motion.div>

          {/* Only this list scrolls internally — a safety valve for many diaries,
              the page itself never does. */}
          <motion.div
            variants={elementVariants}
            className="grid min-h-0 flex-1 auto-rows-min grid-cols-1 gap-[clamp(0.5rem,1.5vh,1.25rem)] overflow-y-auto pr-1 sm:grid-cols-2"
          >
            {diaries.map((diary) => {
              const theme = themes.find((t) => t.id === diary.themeId) ?? themes[0];
              const textClass = theme.textColor === 'dark' ? 'text-stone-900' : 'text-white';
              const mutedTextClass = theme.textColor === 'dark' ? 'text-stone-700/70' : 'text-white/70';
              return (
                <motion.button
                  key={diary.id}
                  onClick={() => onOpen(diary)}
                  whileHover={{ y: -3 }}
                  className={`mc-cover group relative flex min-h-[clamp(7rem,18vh,10rem)] flex-col justify-between overflow-hidden rounded-l-[3px] rounded-r-lg border-2 border-black/10 p-4 text-left shadow-md transition-all duration-200 hover:shadow-lg ${textClass}`}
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
                    <span className="rounded bg-black/15 px-2 py-0.5 text-[10px] opacity-90">{theme.name}</span>
                  </div>

                  <div className="relative mx-1 border-y border-current/25 py-2 text-center">
                    <span className="block font-serif text-sm leading-tight">{theme.name}</span>
                  </div>

                  <div className="relative mt-4 space-y-1">
                    <strong className="block truncate text-[clamp(0.95rem,2vh,1.25rem)] font-normal tracking-tight">{diary.name}</strong>
                    <span className={`block text-[11px] ${mutedTextClass}`}>{diary.entryCount} {diary.entryCount === 1 ? 'page' : 'pages'}</span>
                  </div>

                  <div className={`relative mt-3 flex items-center justify-between border-t pt-3 text-xs ${theme.textColor === 'dark' ? 'border-black/10' : 'border-white/15'} ${mutedTextClass}`}>
                    <span>Open diary</span>
                    <CornerDownRight size={14} className="opacity-50 transition-opacity group-hover:opacity-100" />
                  </div>

                </motion.button>
              );
            })}

            {!diaries.length && (
              <motion.button
                onClick={onCreate}
                whileHover={{ boxShadow: '0 10px 20px rgba(0,0,0,0.1)' }}
                className="col-span-full flex min-h-[clamp(8rem,20vh,12rem)] flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-stone-200 bg-white/50 p-4 text-center text-stone-600 transition-all duration-300 hover:border-stone-400 hover:bg-white"
              >
                <Fingerprint size={26} className="text-stone-400" />
                <div className="max-w-xs space-y-1 px-4">
                  <strong className="block text-sm font-medium text-stone-900 sm:text-base">No diaries yet</strong>
                  <span className="block text-xs text-stone-500">Make one for anything you want to remember.</span>
                </div>
              </motion.button>
            )}
          </motion.div>

          <motion.div variants={elementVariants} className="shrink-0 space-y-2 border-t border-stone-950/5 pt-[clamp(0.5rem,1.5vh,2rem)]">
            <div className="flex items-center gap-2 text-sm text-stone-600"><WifiOff size={14} className="shrink-0 text-emerald-600" /> Saved on this device</div>
          </motion.div>
        </div>

        {/* --- FOOTER (row 3) --- */}
        <footer className="col-span-full flex shrink-0 flex-col justify-between gap-2 border-t border-stone-950/5 pt-[clamp(0.4rem,1.2vh,1rem)] font-mono text-[11px] text-stone-500 md:flex-row md:items-center md:gap-6">
          <div className="max-w-2xl font-sans text-[11px] leading-relaxed text-stone-600 sm:text-[12px]">
            Your diaries stay on this device. Clearing browser data may delete them.
          </div>
          <div className="flex shrink-0 items-center gap-3 self-start rounded-full border border-stone-950/5 bg-white px-3 py-1 text-[10px] shadow-inner md:self-auto">
            <WifiOff size={13} className="text-emerald-500" />
            <span>Private and stored here</span>
          </div>
        </footer>
      </main>
    </motion.section>
  );
}
