'use client';

import { useState } from 'react';

const legendItems = [
    { color: '#f59e0b', icon: '🔊', label: 'Noise' },
    { color: '#ef4444', icon: '🚧', label: 'Construction' },
    { color: '#8b5cf6', icon: '⚠️', label: 'Safety' },
    { color: '#64748b', icon: '🌙', label: 'Lighting' },
    { color: '#3b82f6', icon: '📍', label: 'Other' },
];

export default function Legend() {
    const [isExpanded, setIsExpanded] = useState(true);

    return (
        <div className="absolute bottom-20 left-4 z-40">
            <div className="glass-panel overflow-hidden">
                {/* Header - always visible */}
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="w-full flex items-center justify-between p-3 hover:bg-[var(--color-bg)] transition-colors duration-150"
                    aria-expanded={isExpanded}
                >
                    <span className="text-[11px] font-semibold text-[var(--color-text-primary)] uppercase tracking-wide">
                        Legend
                    </span>
                    <svg
                        className={`w-4 h-4 text-[var(--color-text-tertiary)] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </button>

                {/* Expandable content */}
                <div className={`transition-all duration-200 ease-out ${isExpanded ? 'max-h-48 opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                    <div className="px-3 pb-3 pt-0">
                        {/* Hotspot types */}
                        <div className="space-y-1.5 mb-3">
                            {legendItems.map((item) => (
                                <div key={item.label} className="flex items-center gap-2">
                                    <div
                                        className="w-3 h-3 rounded-full"
                                        style={{ backgroundColor: item.color, opacity: 0.8 }}
                                    />
                                    <span className="text-xs text-[var(--color-text-secondary)]">{item.label}</span>
                                </div>
                            ))}
                        </div>

                        {/* Divider */}
                        <div className="divider my-2" />

                        {/* Severity scale */}
                        <div>
                            <p className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-1.5">
                                Severity
                            </p>
                            <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 rounded-full bg-gradient-to-r from-amber-200 via-orange-400 to-rose-500" />
                                <span className="text-[10px] text-[var(--color-text-tertiary)]">Low → High</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
