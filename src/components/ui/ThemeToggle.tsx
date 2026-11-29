import { Moon, Sun } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useAppStore((state) => state.theme);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} theme`}
      aria-pressed={theme === 'light'}
      title={`Switch to ${nextTheme} theme`}
      className={`focus-ring grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-lime/50 hover:text-lime ${className}`}
    >
      {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  );
}
