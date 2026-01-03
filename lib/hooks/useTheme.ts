'use client';

import { useState, useEffect, useCallback } from 'react';

type Theme = 'light' | 'dark' | 'system';

export function useTheme() {
    // Initialize with the actual current theme to prevent flash
    const [theme, setThemeState] = useState<Theme>(() => {
        if (typeof window === 'undefined') return 'system';
        return (localStorage.getItem('theme') as Theme) || 'system';
    });

    const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() => {
        if (typeof window === 'undefined') return 'light';
        // Check if dark class is already applied (by the inline script)
        return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    });

    // Get system preference
    const getSystemTheme = useCallback((): 'light' | 'dark' => {
        if (typeof window === 'undefined') return 'light';
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }, []);

    // Apply theme to document
    const applyTheme = useCallback((newTheme: 'light' | 'dark') => {
        const root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(newTheme);
        setResolvedTheme(newTheme);
    }, []);

    // Sync state with DOM on mount (the inline script already set the class)
    useEffect(() => {
        const stored = localStorage.getItem('theme') as Theme | null;
        const initialTheme = stored || 'system';
        setThemeState(initialTheme);

        // Read the current class from DOM (set by inline script)
        const currentClass = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        setResolvedTheme(currentClass);

        // Listen for system theme changes
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = (e: MediaQueryListEvent) => {
            const currentTheme = localStorage.getItem('theme') as Theme | null;
            if (!currentTheme || currentTheme === 'system') {
                applyTheme(e.matches ? 'dark' : 'light');
            }
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [applyTheme]);

    // Set theme
    const setTheme = useCallback((newTheme: Theme) => {
        setThemeState(newTheme);
        localStorage.setItem('theme', newTheme);
        const effectiveTheme = newTheme === 'system' ? getSystemTheme() : newTheme;
        applyTheme(effectiveTheme);
    }, [applyTheme, getSystemTheme]);

    return { theme, setTheme, resolvedTheme };
}
