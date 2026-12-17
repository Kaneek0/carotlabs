import { useState, useEffect, useCallback } from 'react';

export const THEME_STORAGE_KEY = 'umaoptima_theme';
export const THEME_MODES = ['tracen', 'midnight', 'obsidian', 'abyss', 'graphite'];

export const THEME_META = {
  tracen: {
    id: 'tracen',
    shortLabel: 'Tracen',
    label: 'Noite no Tracen',
    description: 'Esmeralda com luz de pista',
  },
  midnight: {
    id: 'midnight',
    shortLabel: 'Índigo',
    label: 'Meia-Noite Índigo',
    description: 'Índigo e azul de holofote',
  },
  obsidian: {
    id: 'obsidian',
    shortLabel: 'Obsidiana',
    label: 'Obsidiana Âmbar',
    description: 'Bronze e luz de fim de tarde',
  },
  graphite: {
    id: 'graphite',
    shortLabel: 'Grafite',
    label: 'Grafite',
    description: 'Cinza fosco e azul-petróleo',
  },
  abyss: {
    id: 'abyss',
    shortLabel: 'Abismo',
    label: 'Abismo Profundo',
    description: 'Quase preto, com detalhes lilás',
  },
};

export function normalizeThemeMode(value) {
  if (THEME_MODES.includes(value)) return value;
  return 'tracen';
}

function readSavedThemeMode() {
  try {
    return normalizeThemeMode(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'tracen';
  }
}

export function useTheme() {
  const [themeMode, setThemeModeState] = useState(readSavedThemeMode);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark');
    root.dataset.theme = themeMode;
    root.dataset.themeMode = themeMode;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // armazenamento indisponível
    }
  }, [themeMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncFromStorage = () => {
      setThemeModeState(readSavedThemeMode());
    };
    window.addEventListener('carotlabs-theme-sync', syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener('carotlabs-theme-sync', syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  const setThemeMode = useCallback((nextMode) => {
    setThemeModeState(normalizeThemeMode(nextMode));
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeModeState((prev) => {
      const idx = THEME_MODES.indexOf(prev);
      return THEME_MODES[(idx + 1) % THEME_MODES.length];
    });
  }, []);

  return {
    themeMode,
    themeMeta: THEME_META[themeMode] || THEME_META.tracen,
    setThemeMode,
    cycleTheme,
    isDarkMode: true,
    toggleTheme: cycleTheme,
  };
}
