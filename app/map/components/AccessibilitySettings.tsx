'use client';

import { useState, useEffect } from 'react';
import { useLocalStorage } from '@/lib/hooks';

interface AccessibilitySettingsProps {
    isOpen: boolean;
    onClose: () => void;
}

interface Settings {
    colorBlindMode: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
    reducedMotion: boolean;
    highContrast: boolean;
    largeText: boolean;
    screenReaderOptimized: boolean;
}

const defaultSettings: Settings = {
    colorBlindMode: 'none',
    reducedMotion: false,
    highContrast: false,
    largeText: false,
    screenReaderOptimized: false
};

const colorBlindOptions = [
    { value: 'none', label: 'None', description: 'Default colors' },
    { value: 'protanopia', label: 'Protanopia', description: 'Red-blind friendly' },
    { value: 'deuteranopia', label: 'Deuteranopia', description: 'Green-blind friendly' },
    { value: 'tritanopia', label: 'Tritanopia', description: 'Blue-blind friendly' }
];

export default function AccessibilitySettings({ isOpen, onClose }: AccessibilitySettingsProps) {
    const [settings, setSettings] = useLocalStorage<Settings>('accessibility-settings', defaultSettings);
    const [localSettings, setLocalSettings] = useState<Settings>(settings);

    useEffect(() => {
        setLocalSettings(settings);
    }, [settings]);

    // Apply settings to document
    useEffect(() => {
        const root = document.documentElement;

        // Color blind mode
        root.setAttribute('data-color-blind', settings.colorBlindMode);

        // Reduced motion
        if (settings.reducedMotion) {
            root.classList.add('reduce-motion');
        } else {
            root.classList.remove('reduce-motion');
        }

        // High contrast
        if (settings.highContrast) {
            root.classList.add('high-contrast');
        } else {
            root.classList.remove('high-contrast');
        }

        // Large text
        if (settings.largeText) {
            root.classList.add('large-text');
        } else {
            root.classList.remove('large-text');
        }

        // Screen reader optimized
        if (settings.screenReaderOptimized) {
            root.setAttribute('data-sr-optimized', 'true');
        } else {
            root.removeAttribute('data-sr-optimized');
        }
    }, [settings]);

    const handleSave = () => {
        setSettings(localSettings);
        onClose();
    };

    const handleReset = () => {
        setLocalSettings(defaultSettings);
        setSettings(defaultSettings);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[2000] p-4">
            <div className="bg-[var(--card-bg)] rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-auto">
                {/* Header */}
                <div className="p-4 border-b border-[var(--border-color)] flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-[var(--foreground)]">
                        ♿ Accessibility Settings
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-[var(--hover-bg)] rounded-lg transition-colors"
                        aria-label="Close accessibility settings"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-4 space-y-6">
                    {/* Color Blind Mode */}
                    <div className="space-y-3">
                        <label className="text-sm font-medium text-[var(--foreground)]">
                            Color Vision Mode
                        </label>
                        <div className="grid gap-2">
                            {colorBlindOptions.map((option) => (
                                <button
                                    key={option.value}
                                    onClick={() => setLocalSettings({ ...localSettings, colorBlindMode: option.value as Settings['colorBlindMode'] })}
                                    className={`p-3 rounded-xl text-left transition-all ${localSettings.colorBlindMode === option.value
                                            ? 'bg-teal-500/20 border-2 border-teal-500'
                                            : 'bg-[var(--hover-bg)] border-2 border-transparent hover:border-teal-500/50'
                                        }`}
                                >
                                    <div className="font-medium text-[var(--foreground)]">{option.label}</div>
                                    <div className="text-sm text-[var(--muted)]">{option.description}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Toggle Settings */}
                    <div className="space-y-3">
                        <label className="text-sm font-medium text-[var(--foreground)]">
                            Display Options
                        </label>

                        {/* Reduced Motion */}
                        <div className="flex items-center justify-between p-3 bg-[var(--hover-bg)] rounded-xl">
                            <div>
                                <div className="font-medium text-[var(--foreground)]">Reduced Motion</div>
                                <div className="text-sm text-[var(--muted)]">Minimize animations</div>
                            </div>
                            <button
                                onClick={() => setLocalSettings({ ...localSettings, reducedMotion: !localSettings.reducedMotion })}
                                className={`w-12 h-6 rounded-full transition-colors ${localSettings.reducedMotion ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'
                                    }`}
                                role="switch"
                                aria-checked={localSettings.reducedMotion}
                            >
                                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${localSettings.reducedMotion ? 'translate-x-6' : 'translate-x-0.5'
                                    }`} />
                            </button>
                        </div>

                        {/* High Contrast */}
                        <div className="flex items-center justify-between p-3 bg-[var(--hover-bg)] rounded-xl">
                            <div>
                                <div className="font-medium text-[var(--foreground)]">High Contrast</div>
                                <div className="text-sm text-[var(--muted)]">Increase color contrast</div>
                            </div>
                            <button
                                onClick={() => setLocalSettings({ ...localSettings, highContrast: !localSettings.highContrast })}
                                className={`w-12 h-6 rounded-full transition-colors ${localSettings.highContrast ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'
                                    }`}
                                role="switch"
                                aria-checked={localSettings.highContrast}
                            >
                                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${localSettings.highContrast ? 'translate-x-6' : 'translate-x-0.5'
                                    }`} />
                            </button>
                        </div>

                        {/* Large Text */}
                        <div className="flex items-center justify-between p-3 bg-[var(--hover-bg)] rounded-xl">
                            <div>
                                <div className="font-medium text-[var(--foreground)]">Large Text</div>
                                <div className="text-sm text-[var(--muted)]">Increase text size</div>
                            </div>
                            <button
                                onClick={() => setLocalSettings({ ...localSettings, largeText: !localSettings.largeText })}
                                className={`w-12 h-6 rounded-full transition-colors ${localSettings.largeText ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'
                                    }`}
                                role="switch"
                                aria-checked={localSettings.largeText}
                            >
                                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${localSettings.largeText ? 'translate-x-6' : 'translate-x-0.5'
                                    }`} />
                            </button>
                        </div>

                        {/* Screen Reader */}
                        <div className="flex items-center justify-between p-3 bg-[var(--hover-bg)] rounded-xl">
                            <div>
                                <div className="font-medium text-[var(--foreground)]">Screen Reader Mode</div>
                                <div className="text-sm text-[var(--muted)]">Enhanced ARIA labels</div>
                            </div>
                            <button
                                onClick={() => setLocalSettings({ ...localSettings, screenReaderOptimized: !localSettings.screenReaderOptimized })}
                                className={`w-12 h-6 rounded-full transition-colors ${localSettings.screenReaderOptimized ? 'bg-teal-500' : 'bg-gray-300 dark:bg-gray-600'
                                    }`}
                                role="switch"
                                aria-checked={localSettings.screenReaderOptimized}
                            >
                                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${localSettings.screenReaderOptimized ? 'translate-x-6' : 'translate-x-0.5'
                                    }`} />
                            </button>
                        </div>
                    </div>

                    {/* Color Preview */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-[var(--foreground)]">
                            Route Color Preview
                        </label>
                        <div className="flex gap-2">
                            <div className="flex-1 h-8 rounded-lg route-color-low flex items-center justify-center text-xs font-medium text-white">
                                Quiet
                            </div>
                            <div className="flex-1 h-8 rounded-lg route-color-medium flex items-center justify-center text-xs font-medium text-white">
                                Moderate
                            </div>
                            <div className="flex-1 h-8 rounded-lg route-color-high flex items-center justify-center text-xs font-medium text-white">
                                Loud
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                        <button
                            onClick={handleReset}
                            className="flex-1 py-3 border border-[var(--border-color)] text-[var(--foreground)] rounded-xl font-medium hover:bg-[var(--hover-bg)] transition-colors"
                        >
                            Reset to Default
                        </button>
                        <button
                            onClick={handleSave}
                            className="flex-1 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl font-medium hover:opacity-90 transition-opacity"
                        >
                            Save Settings
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
