import { BookOpen, Home, Moon, Plus, Sun } from 'lucide-react';

type TopbarProps = {
  onHome: () => void;
  onCreate: () => void;
  isInsideDiary: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
};

export function Topbar({ onHome, onCreate, isInsideDiary, darkMode, onToggleDarkMode }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-stone-950/10 bg-[#fbfaf6]/86 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-10">
      {/* --- WORDMARK: brass plaque badge, matches home/create header --- */}
      <button
        className="group flex min-w-0 items-center gap-3 text-stone-950"
        onClick={onHome}
        aria-label="MindCache home"
      >
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-[#e9e3d9] bg-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.05),0_6px_14px_rgba(0,0,0,0.1)] transition-transform group-hover:scale-105">
          <BookOpen size={18} className="stroke-[1.5] text-stone-700" />
        </span>
        <span className="grid min-w-0 gap-0.5 text-left">
          <strong className="font-serif text-base italic leading-none tracking-tight text-stone-950">MindCache</strong>
          <small className="hidden text-xs text-stone-500 sm:block">
            Your private diaries
          </small>
        </span>
      </button>

      {/* --- NAV: icon ring + dark slab CTA, matches "Begin a fresh spine" button --- */}
      <nav className="flex items-center gap-3">
        <button
          onClick={onToggleDarkMode}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-950/10 bg-white text-stone-600 shadow-sm transition-colors hover:border-stone-950/30 hover:text-stone-950"
        >
          {darkMode ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button
          onClick={onHome}
          title="Home"
          aria-label="Home"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-950/10 bg-white text-stone-600 shadow-sm transition-all hover:border-stone-950/30 hover:text-stone-950 hover:shadow"
        >
          <Home size={17} className="stroke-[1.5]" />
        </button>

        {!isInsideDiary && (
          <button
            onClick={onCreate}
            className="group flex items-center gap-2 rounded-r-xl rounded-l-md border-2 border-stone-950/10 bg-[#3c3732] px-4 py-2 text-sm font-normal text-stone-50 shadow-md transition-all hover:shadow-lg active:scale-[0.98]"
          >
            <Plus size={16} className="stroke-[1.5] text-stone-300 transition-colors group-hover:text-stone-50" />
            <span className="tracking-tight">New diary</span>
          </button>
        )}
      </nav>
    </header>
  );
}
