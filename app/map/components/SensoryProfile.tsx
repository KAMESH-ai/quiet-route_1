'use client';

import { useState } from 'react';

export interface SensoryTriggers {
    noise: boolean;
    crowds: boolean;
    construction: boolean;
    traffic: boolean;
    poorLighting: boolean;
    dogs: boolean;
    schools: boolean;
    markets: boolean;
}

interface SensoryProfileProps {
    triggers: SensoryTriggers;
    onTriggersChange: (triggers: SensoryTriggers) => void;
    isOpen: boolean;
    onClose: () => void;
}

const triggerOptions: { key: keyof SensoryTriggers; label: string; emoji: string; description: string }[] = [
    { key: 'noise', label: 'Loud Noise', emoji: '🔊', description: 'Honking, construction sounds, loud music' },
    { key: 'crowds', label: 'Crowded Areas', emoji: '👥', description: 'Markets, bus stops, busy junctions' },
    { key: 'construction', label: 'Construction', emoji: '🚧', description: 'Building sites, road work' },
    { key: 'traffic', label: 'Heavy Traffic', emoji: '🚗', description: 'Busy roads, highways, intersections' },
    { key: 'poorLighting', label: 'Poor Lighting', emoji: '🌑', description: 'Dimly lit streets, underpasses' },
    { key: 'dogs', label: 'Stray Dogs', emoji: '🐕', description: 'Areas known for stray animals' },
    { key: 'schools', label: 'Schools/Colleges', emoji: '🏫', description: 'Noisy during entry/exit times' },
    { key: 'markets', label: 'Markets/Bazaars', emoji: '🛒', description: 'Busy shopping areas' },
];

export default function SensoryProfile({ triggers, onTriggersChange, isOpen, onClose }: SensoryProfileProps) {
    const [localTriggers, setLocalTriggers] = useState<SensoryTriggers>(triggers);

    if (!isOpen) return null;

    const handleToggle = (key: keyof SensoryTriggers) => {
        setLocalTriggers(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    const handleSave = () => {
        onTriggersChange(localTriggers);
        onClose();
    };

    const selectedCount = Object.values(localTriggers).filter(Boolean).length;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-h-[85vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
                            <span className="text-xl">🧠</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                                Sensory Profile
                            </h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">
                                Personalize your route preferences
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="btn-icon w-8 h-8"
                        aria-label="Close"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Scrollable content */}
                <div className="overflow-y-auto flex-1 -mx-1 px-1">
                    <div className="grid grid-cols-2 gap-2 mb-5">
                        {triggerOptions.map(({ key, label, emoji, description }) => (
                            <button
                                key={key}
                                onClick={() => handleToggle(key)}
                                className={`flex flex-col items-start p-3 rounded-lg border text-left transition-all duration-150 ${localTriggers[key]
                                        ? 'border-[var(--color-accent)] bg-[var(--color-accent-muted)]'
                                        : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg)]'
                                    }`}
                            >
                                <div className="flex items-center justify-between w-full mb-1.5">
                                    <span className="text-lg">{emoji}</span>
                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${localTriggers[key]
                                            ? 'border-[var(--color-accent)] bg-[var(--color-accent)]'
                                            : 'border-[var(--color-border-strong)]'
                                        }`}>
                                        {localTriggers[key] && (
                                            <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </div>
                                </div>
                                <span className={`text-sm font-medium ${localTriggers[key] ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-primary)]'}`}>
                                    {label}
                                </span>
                                <span className="text-[10px] text-[var(--color-text-tertiary)] leading-tight mt-0.5">
                                    {description}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="pt-4 border-t border-[var(--color-border)] mt-auto">
                    <div className="flex items-center justify-between mb-4 px-3 py-2 bg-[var(--color-bg)] rounded-lg">
                        <span className="text-xs text-[var(--color-text-secondary)]">Selected triggers</span>
                        <span className="text-sm font-semibold text-[var(--color-accent)]">{selectedCount} / {triggerOptions.length}</span>
                    </div>

                    <div className="flex gap-3">
                        <button onClick={onClose} className="btn-secondary flex-1">
                            Cancel
                        </button>
                        <button onClick={handleSave} className="btn-primary flex-1">
                            Save Profile
                        </button>
                    </div>

                    <p className="text-[10px] text-[var(--color-text-tertiary)] mt-3 text-center">
                        Saved locally to personalize your routes
                    </p>
                </div>
            </div>
        </div>
    );
}

export const defaultTriggers: SensoryTriggers = {
    noise: true,
    crowds: false,
    construction: true,
    traffic: false,
    poorLighting: false,
    dogs: false,
    schools: false,
    markets: false,
};
