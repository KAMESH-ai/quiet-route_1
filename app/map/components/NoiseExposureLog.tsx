'use client';

import { useState, useEffect } from 'react';
import { useLocalStorage } from '@/lib/hooks';

interface NoiseExposureEntry {
    id: string;
    date: string;
    duration: number; // minutes
    averageNoise: number; // 0-100
    maxNoise: number;
    routeName?: string;
    notes?: string;
}

interface NoiseExposureLogProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function NoiseExposureLog({ isOpen, onClose }: NoiseExposureLogProps) {
    const [entries, setEntries] = useLocalStorage<NoiseExposureEntry[]>('noise-exposure-log', []);
    const [view, setView] = useState<'log' | 'stats' | 'add'>('log');
    const [newEntry, setNewEntry] = useState({
        duration: 30,
        averageNoise: 50,
        maxNoise: 70,
        routeName: '',
        notes: ''
    });

    // Calculate stats
    const getWeeklyStats = () => {
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const weekEntries = entries.filter(e => new Date(e.date) >= weekAgo);

        if (weekEntries.length === 0) {
            return { totalMinutes: 0, avgNoise: 0, entries: 0, trend: 'stable' as const };
        }

        const totalMinutes = weekEntries.reduce((sum, e) => sum + e.duration, 0);
        const avgNoise = weekEntries.reduce((sum, e) => sum + e.averageNoise, 0) / weekEntries.length;

        // Compare to previous week
        const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
        const prevWeekEntries = entries.filter(e => {
            const date = new Date(e.date);
            return date >= twoWeeksAgo && date < weekAgo;
        });

        let trend: 'improving' | 'worsening' | 'stable' = 'stable';
        if (prevWeekEntries.length > 0) {
            const prevAvg = prevWeekEntries.reduce((sum, e) => sum + e.averageNoise, 0) / prevWeekEntries.length;
            if (avgNoise < prevAvg - 5) trend = 'improving';
            else if (avgNoise > prevAvg + 5) trend = 'worsening';
        }

        return { totalMinutes, avgNoise: Math.round(avgNoise), entries: weekEntries.length, trend };
    };

    const getDailyBreakdown = () => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const breakdown = days.map(day => ({ day, avgNoise: 0, count: 0 }));

        entries.forEach(entry => {
            const dayIndex = new Date(entry.date).getDay();
            breakdown[dayIndex].avgNoise += entry.averageNoise;
            breakdown[dayIndex].count += 1;
        });

        return breakdown.map(d => ({
            ...d,
            avgNoise: d.count > 0 ? Math.round(d.avgNoise / d.count) : 0
        }));
    };

    const addEntry = () => {
        const entry: NoiseExposureEntry = {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            duration: newEntry.duration,
            averageNoise: newEntry.averageNoise,
            maxNoise: newEntry.maxNoise,
            routeName: newEntry.routeName || undefined,
            notes: newEntry.notes || undefined
        };

        setEntries([entry, ...entries]);
        setNewEntry({ duration: 30, averageNoise: 50, maxNoise: 70, routeName: '', notes: '' });
        setView('log');
    };

    const deleteEntry = (id: string) => {
        setEntries(entries.filter(e => e.id !== id));
    };

    const getNoiseLevel = (noise: number): { label: string; color: string; emoji: string } => {
        if (noise <= 30) return { label: 'Very Quiet', color: 'text-green-500', emoji: '🌿' };
        if (noise <= 50) return { label: 'Quiet', color: 'text-teal-500', emoji: '😌' };
        if (noise <= 70) return { label: 'Moderate', color: 'text-yellow-500', emoji: '😐' };
        return { label: 'Loud', color: 'text-red-500', emoji: '😣' };
    };

    const formatDate = (dateStr: string): string => {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const days = Math.floor(diff / (24 * 60 * 60 * 1000));

        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days} days ago`;
        return date.toLocaleDateString();
    };

    if (!isOpen) return null;

    const stats = getWeeklyStats();
    const dailyBreakdown = getDailyBreakdown();

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                            <span className="text-xl">📊</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Noise Exposure Log</h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">Track your daily noise exposure</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="btn-icon w-8 h-8">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mb-4">
                    {(['log', 'stats', 'add'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setView(tab)}
                            className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${view === tab
                                ? 'bg-teal-500 text-white'
                                : 'bg-[var(--color-bg)] text-[var(--color-text-primary)] hover:bg-teal-500/20'
                                }`}
                        >
                            {tab === 'add' ? '+ Add Entry' : tab}
                        </button>
                    ))}
                </div>

                <div>
                    {view === 'log' && (
                        <div className="space-y-3">
                            {entries.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-4xl mb-2">📝</p>
                                    <p className="text-[var(--color-text-secondary)]">No entries yet</p>
                                    <button
                                        onClick={() => setView('add')}
                                        className="mt-3 text-teal-500 hover:underline text-sm"
                                    >
                                        Add your first entry
                                    </button>
                                </div>
                            ) : (
                                entries.slice(0, 20).map((entry) => {
                                    const level = getNoiseLevel(entry.averageNoise);
                                    return (
                                        <div
                                            key={entry.id}
                                            className="p-3 bg-[var(--color-bg)] rounded-xl border border-[var(--color-border)]"
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xl">{level.emoji}</span>
                                                    <div>
                                                        <div className="font-medium text-[var(--color-text-primary)]">
                                                            {entry.routeName || 'General Exposure'}
                                                        </div>
                                                        <div className="text-sm text-[var(--color-text-tertiary)]">
                                                            {formatDate(entry.date)} • {entry.duration} min
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => deleteEntry(entry.id)}
                                                    className="p-1 text-[var(--color-text-tertiary)] hover:text-red-500 transition-colors"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                            <div className="mt-2 flex gap-4 text-sm">
                                                <div>
                                                    <span className="text-[var(--color-text-tertiary)]">Avg: </span>
                                                    <span className={level.color}>{entry.averageNoise}%</span>
                                                </div>
                                                <div>
                                                    <span className="text-[var(--color-text-tertiary)]">Max: </span>
                                                    <span className="text-[var(--color-text-primary)]">{entry.maxNoise}%</span>
                                                </div>
                                            </div>
                                            {entry.notes && (
                                                <div className="mt-2 text-sm text-[var(--color-text-tertiary)] italic">
                                                    "{entry.notes}"
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}

                    {view === 'stats' && (
                        <div className="space-y-4">
                            {/* Weekly Summary */}
                            <div className="p-4 bg-gradient-to-r from-teal-500/20 to-cyan-500/20 rounded-xl border border-teal-500/30">
                                <div className="text-sm text-[var(--color-text-tertiary)] mb-2">This Week</div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <div className="text-2xl font-bold text-[var(--color-text-primary)]">
                                            {stats.entries}
                                        </div>
                                        <div className="text-xs text-[var(--color-text-tertiary)]">Entries</div>
                                    </div>
                                    <div>
                                        <div className="text-2xl font-bold text-[var(--color-text-primary)]">
                                            {stats.avgNoise}%
                                        </div>
                                        <div className="text-xs text-[var(--color-text-tertiary)]">Avg Noise</div>
                                    </div>
                                    <div>
                                        <div className="text-2xl font-bold text-[var(--color-text-primary)]">
                                            {Math.round(stats.totalMinutes / 60)}h
                                        </div>
                                        <div className="text-xs text-[var(--color-text-tertiary)]">Total Time</div>
                                    </div>
                                </div>
                                <div className="mt-3 flex items-center gap-2">
                                    <span className={`text-sm ${stats.trend === 'improving' ? 'text-green-500' :
                                        stats.trend === 'worsening' ? 'text-red-500' : 'text-[var(--color-text-tertiary)]'
                                        }`}>
                                        {stats.trend === 'improving' && '📉 Improving from last week'}
                                        {stats.trend === 'worsening' && '📈 Higher than last week'}
                                        {stats.trend === 'stable' && '➡️ Stable from last week'}
                                    </span>
                                </div>
                            </div>

                            {/* Daily Breakdown */}
                            <div>
                                <div className="text-sm font-medium text-[var(--color-text-primary)] mb-3">
                                    Average by Day
                                </div>
                                <div className="flex items-end justify-between gap-1 h-32">
                                    {dailyBreakdown.map((day) => (
                                        <div key={day.day} className="flex-1 flex flex-col items-center">
                                            <div
                                                className="w-full rounded-t transition-all"
                                                style={{
                                                    height: `${Math.max(day.avgNoise, 5)}%`,
                                                    backgroundColor: day.avgNoise <= 30 ? '#22c55e' :
                                                        day.avgNoise <= 50 ? '#14b8a6' :
                                                            day.avgNoise <= 70 ? '#eab308' : '#ef4444'
                                                }}
                                            />
                                            <div className="text-xs text-[var(--color-text-tertiary)] mt-1">{day.day}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Tips */}
                            <div className="p-3 bg-teal-500/10 rounded-xl border border-teal-500/20">
                                <div className="text-sm text-teal-600 dark:text-teal-400">
                                    💡 <strong>Tip:</strong> Try to keep your average weekly noise exposure below 50%
                                    for optimal sensory wellness.
                                </div>
                            </div>
                        </div>
                    )}

                    {view === 'add' && (
                        <div className="space-y-4">
                            {/* Duration */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[var(--color-text-primary)]">
                                    Duration: {newEntry.duration} minutes
                                </label>
                                <input
                                    type="range"
                                    min="5"
                                    max="180"
                                    step="5"
                                    value={newEntry.duration}
                                    onChange={(e) => setNewEntry({ ...newEntry, duration: parseInt(e.target.value) })}
                                    className="w-full accent-teal-500"
                                />
                            </div>

                            {/* Average Noise */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[var(--color-text-primary)]">
                                    Average Noise Level: {newEntry.averageNoise}%
                                    <span className={`ml-2 ${getNoiseLevel(newEntry.averageNoise).color}`}>
                                        ({getNoiseLevel(newEntry.averageNoise).label})
                                    </span>
                                </label>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={newEntry.averageNoise}
                                    onChange={(e) => setNewEntry({ ...newEntry, averageNoise: parseInt(e.target.value) })}
                                    className="w-full accent-teal-500"
                                />
                            </div>

                            {/* Max Noise */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[var(--color-text-primary)]">
                                    Peak Noise Level: {newEntry.maxNoise}%
                                </label>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={newEntry.maxNoise}
                                    onChange={(e) => setNewEntry({ ...newEntry, maxNoise: parseInt(e.target.value) })}
                                    className="w-full accent-teal-500"
                                />
                            </div>

                            {/* Route Name */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[var(--color-text-primary)]">
                                    Route/Location (optional)
                                </label>
                                <input
                                    type="text"
                                    value={newEntry.routeName}
                                    onChange={(e) => setNewEntry({ ...newEntry, routeName: e.target.value })}
                                    placeholder="e.g., Morning commute"
                                    className="w-full px-3 py-2 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)]"
                                />
                            </div>

                            {/* Notes */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-[var(--color-text-primary)]">
                                    Notes (optional)
                                </label>
                                <textarea
                                    value={newEntry.notes}
                                    onChange={(e) => setNewEntry({ ...newEntry, notes: e.target.value })}
                                    placeholder="How did you feel?"
                                    rows={2}
                                    className="w-full px-3 py-2 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] resize-none"
                                />
                            </div>

                            {/* Submit */}
                            <button
                                onClick={addEntry}
                                className="w-full py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl font-medium hover:opacity-90 transition-opacity"
                            >
                                Save Entry
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
