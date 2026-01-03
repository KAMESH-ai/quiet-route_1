'use client';

import { useState, useEffect } from 'react';

interface TimeAwarenessProps {
    onTimeChange?: (hour: number, noiseLevel: 'low' | 'moderate' | 'high') => void;
}

// Noise level predictions based on time of day
const getNoiseLevel = (hour: number): { level: 'low' | 'moderate' | 'high'; percentage: number; description: string } => {
    // Early morning (5-7): Low noise
    if (hour >= 5 && hour < 7) {
        return { level: 'low', percentage: 25, description: 'Early morning quiet' };
    }
    // Morning rush (7-9): High noise
    if (hour >= 7 && hour < 9) {
        return { level: 'high', percentage: 85, description: 'Morning rush hour' };
    }
    // Mid-morning (9-12): Moderate
    if (hour >= 9 && hour < 12) {
        return { level: 'moderate', percentage: 55, description: 'Regular activity' };
    }
    // Lunch time (12-14): Moderate-High
    if (hour >= 12 && hour < 14) {
        return { level: 'moderate', percentage: 65, description: 'Lunch hour activity' };
    }
    // Afternoon (14-17): Moderate
    if (hour >= 14 && hour < 17) {
        return { level: 'moderate', percentage: 50, description: 'Afternoon activity' };
    }
    // Evening rush (17-20): High noise
    if (hour >= 17 && hour < 20) {
        return { level: 'high', percentage: 90, description: 'Evening rush hour' };
    }
    // Evening (20-22): Moderate
    if (hour >= 20 && hour < 22) {
        return { level: 'moderate', percentage: 45, description: 'Evening wind-down' };
    }
    // Night (22-5): Low noise
    return { level: 'low', percentage: 20, description: 'Night time quiet' };
};

// Best times to travel
const getBestTimes = (): { time: string; level: 'low' | 'moderate' | 'high' }[] => {
    return [
        { time: '5:00 - 7:00', level: 'low' },
        { time: '10:00 - 12:00', level: 'moderate' },
        { time: '14:00 - 16:00', level: 'moderate' },
        { time: '22:00 - 5:00', level: 'low' },
    ];
};

export default function TimeAwareness({ onTimeChange }: TimeAwarenessProps) {
    const [currentHour, setCurrentHour] = useState(new Date().getHours());
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        // Update current hour every minute
        const interval = setInterval(() => {
            const hour = new Date().getHours();
            setCurrentHour(hour);
        }, 60000);

        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const noiseInfo = getNoiseLevel(currentHour);
        onTimeChange?.(currentHour, noiseInfo.level);
    }, [currentHour, onTimeChange]);

    const noiseInfo = getNoiseLevel(currentHour);
    const bestTimes = getBestTimes();

    const levelColors = {
        low: 'text-emerald-600 bg-emerald-100',
        moderate: 'text-amber-600 bg-amber-100',
        high: 'text-rose-600 bg-rose-100',
    };

    const levelIcons = {
        low: '🌙',
        moderate: '☀️',
        high: '🔔',
    };

    // Generate 24-hour timeline data
    const timelineData = Array.from({ length: 24 }, (_, i) => ({
        hour: i,
        ...getNoiseLevel(i),
    }));

    return (
        <div className="relative">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="glass-panel px-3 py-2 flex items-center gap-2 hover:bg-[var(--color-surface)] transition-all cursor-pointer"
                aria-expanded={isExpanded}
            >
                <span className="text-lg">{levelIcons[noiseInfo.level]}</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${levelColors[noiseInfo.level]}`}>
                    {noiseInfo.level.charAt(0).toUpperCase() + noiseInfo.level.slice(1)} noise
                </span>
                <svg className={`w-3 h-3 text-[var(--color-text-tertiary)] transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {isExpanded && (
                <div className="absolute top-full right-0 mt-2 glass-panel p-4 min-w-[280px] z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="mb-4">
                        <p className="text-sm font-medium text-[var(--color-text-primary)] mb-1">
                            Current Time: {currentHour.toString().padStart(2, '0')}:00
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                            {noiseInfo.description}
                        </p>
                    </div>

                    {/* 24-hour noise timeline */}
                    <div className="mb-4">
                        <p className="text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2">
                            24-Hour Noise Forecast
                        </p>
                        <div className="flex gap-0.5 h-8">
                            {timelineData.map((data, i) => (
                                <div
                                    key={i}
                                    className={`flex-1 rounded-sm transition-all ${i === currentHour ? 'ring-2 ring-[var(--color-accent)] ring-offset-1' : ''
                                        }`}
                                    style={{
                                        backgroundColor: data.level === 'low'
                                            ? '#10b981'
                                            : data.level === 'moderate'
                                                ? '#f59e0b'
                                                : '#ef4444',
                                        opacity: 0.3 + (data.percentage / 100) * 0.7,
                                    }}
                                    title={`${i}:00 - ${data.description}`}
                                />
                            ))}
                        </div>
                        <div className="flex justify-between text-[10px] text-[var(--color-text-tertiary)] mt-1">
                            <span>0:00</span>
                            <span>6:00</span>
                            <span>12:00</span>
                            <span>18:00</span>
                            <span>24:00</span>
                        </div>
                    </div>

                    {/* Best times to travel */}
                    <div className="pt-3 border-t border-[var(--color-border)]">
                        <p className="text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2">
                            Best Times to Travel
                        </p>
                        <div className="space-y-1.5">
                            {bestTimes.map((time, i) => (
                                <div key={i} className="flex items-center justify-between text-sm">
                                    <span className="text-[var(--color-text-secondary)]">{time.time}</span>
                                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${levelColors[time.level]}`}>
                                        {time.level}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
