
"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Theme = 'multi' | 'vintage' | 'general' | 'emerald';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<Theme>('multi');

  useEffect(() => {
    // On mount, read the theme from localStorage
    const storedTheme = localStorage.getItem('app-theme') as Theme | null;
    if (storedTheme && ['multi', 'vintage', 'general', 'emerald'].includes(storedTheme)) {
      setTheme(storedTheme);
    }
  }, []);

  useEffect(() => {
    // Whenever the theme state changes, update the data-theme attribute on the document
    document.documentElement.removeAttribute('data-theme');
    if (theme !== 'multi') { // 'multi' is the default theme with no data-theme attribute
      document.documentElement.setAttribute('data-theme', theme);
    }
    // Also, save the new theme to localStorage
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
