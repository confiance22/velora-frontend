import { create } from 'zustand';
import type { User } from '../types';

export type Theme = 'dark' | 'light';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppState {
  user: User | null;
  token: string | null;
  theme: Theme;
  lowPower: boolean;
  scrollProgress: number;
  toasts: Toast[];
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setLowPower: (lowPower: boolean) => void;
  setScrollProgress: (progress: number) => void;
  toast: (message: string, type?: Toast['type']) => void;
  dismissToast: (id: number) => void;
}

const THEME_KEY = 'velora_theme';

function readInitialTheme(): Theme {
  const stored = localStorage.getItem(THEME_KEY);
  return stored === 'light' || stored === 'dark' ? stored : 'light';
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  localStorage.setItem(THEME_KEY, theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F4FAFF' : '#05070C');
}

const initialTheme = readInitialTheme();
applyTheme(initialTheme);

const initialToken = localStorage.getItem('velora_token');
const initialUserRaw = localStorage.getItem('velora_user');

export const useAppStore = create<AppState>((set, get) => ({
  user: initialUserRaw ? (JSON.parse(initialUserRaw) as User) : null,
  token: initialToken,
  theme: initialTheme,
  lowPower: window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerWidth < 768,
  scrollProgress: 0,
  toasts: [],
  setAuth: (token, user) => {
    localStorage.setItem('velora_token', token);
    localStorage.setItem('velora_user', JSON.stringify(user));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem('velora_token');
    localStorage.removeItem('velora_user');
    set({ token: null, user: null });
  },
  setTheme: (theme) => {
    applyTheme(theme);
    set({ theme });
  },
  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    set({ theme: next });
  },
  setLowPower: (lowPower) => set({ lowPower }),
  setScrollProgress: (scrollProgress) => set({ scrollProgress }),
  toast: (message, type = 'info') => {
    const id = Date.now() + Math.random();
    set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
    window.setTimeout(() => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })), 4200);
  },
  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
