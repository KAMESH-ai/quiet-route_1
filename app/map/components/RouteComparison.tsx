'use client';

import { useState } from 'react';

interface RouteData {
    id: string;
    name: string;
    distance: number;
    duration: number;
    stressScore: number;
    quietPercentage: number;
    color: string;
}

interface RouteComparisonProps {
    isOpen: boolean;
    onClose: () => void;
    routes: RouteData[];
    onSelectRoute: (routeId: string) => void;
    selectedRouteId: string | null;
}

export default function RouteComparison({
    isOpen,
    onClose,
    routes,
    onSelectRoute,
    selectedRouteId
}: RouteComparisonProps) {
    const [sortBy, setSortBy] = useState<'quietest' | 'fastest' | 'shortest'>('quietest');

    const formatDuration = (seconds: number): string => {
        const mins = Math.round(seconds / 60);
        if (mins < 60) return `${mins} min`;
        const hours = Math.floor(mins / 60);
        const remainingMins = mins % 60;
        return `${hours}h ${remainingMins}m`;
    };

    const formatDistance = (meters: number): string => {
        if (meters < 1000) return `${Math.round(meters)}m`;
        return `${(meters / 1000).toFixed(1)} km`;
    };

    const getStressLabel = (score: number): { label: string; color: string } => {
        if (score <= 30) return { label: 'Very Calm', color: 'text-green-500' };
        if (score <= 50) return { label: 'Calm', color: 'text-teal-500' };
        if (score <= 70) return { label: 'Moderate', color: 'text-yellow-500' };
        return { label: 'Stressful', color: 'text-red-500' };
    };

    const sortedRoutes = [...routes].sort((a, b) => {
        switch (sortBy) {
            case 'quietest':
                return a.stressScore - b.stressScore;
            case 'fastest':
                return a.duration - b.duration;
            case 'shortest':
                return a.distance - b.distance;
            default:
                return 0;
        }
    });

    const getBestRoute = (criteria: 'quietest' | 'fastest' | 'shortest'): string | null => {
        if (routes.length === 0) return null;
        const sorted = [...routes].sort((a, b) => {
            switch (criteria) {
                case 'quietest': return a.stressScore - b.stressScore;
                case 'fastest': return a.duration - b.duration;
                case 'shortest': return a.distance - b.distance;
                default: return 0;
            }
        });
        return sorted[0]?.id;
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-w-lg" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                            <span className="text-xl">📊</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Compare Routes</h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">Find the best path for your needs</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="btn-icon w-8 h-8">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="space-y-4">
                    {routes.length === 0 ? (
                        <div className="text-center py-8">
                            <span className="text-4xl mb-3 block">📊</span>
                            <p className="text-[var(--color-text-secondary)]">No routes to compare.</p>
                            <p className="text-sm text-[var(--color-text-tertiary)] mt-1">
                                Calculate a route first to see comparison options.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Sort Options */}
                            <div className="flex gap-2">
                                <span className="text-sm text-[var(--color-text-tertiary)] py-1">Sort by:</span>
                                {(['quietest', 'fastest', 'shortest'] as const).map((option) => (
                                    <button
                                        key={option}
                                        onClick={() => setSortBy(option)}
                                        className={`px-3 py-1 rounded-full text-sm capitalize transition-colors ${sortBy === option
                                            ? 'bg-teal-500 text-white'
                                            : 'bg-[var(--color-bg)] text-[var(--color-text-primary)] hover:bg-teal-500/20'
                                            }`}
                                    >
                                        {option}
                                    </button>
                                ))}
                            </div>

                            {/* Quick Stats */}
                            <div className="grid grid-cols-3 gap-2">
                                <div className="p-3 bg-green-500/10 rounded-xl text-center border border-green-500/20">
                                    <div className="text-xs text-[var(--color-text-tertiary)]">Quietest</div>
                                    <div className="text-lg font-bold text-green-500">
                                        {routes.find(r => r.id === getBestRoute('quietest'))?.name || '-'}
                                    </div>
                                </div>
                                <div className="p-3 bg-blue-500/10 rounded-xl text-center border border-blue-500/20">
                                    <div className="text-xs text-[var(--color-text-tertiary)]">Fastest</div>
                                    <div className="text-lg font-bold text-blue-500">
                                        {routes.find(r => r.id === getBestRoute('fastest'))?.name || '-'}
                                    </div>
                                </div>
                                <div className="p-3 bg-purple-500/10 rounded-xl text-center border border-purple-500/20">
                                    <div className="text-xs text-[var(--color-text-tertiary)]">Shortest</div>
                                    <div className="text-lg font-bold text-purple-500">
                                        {routes.find(r => r.id === getBestRoute('shortest'))?.name || '-'}
                                    </div>
                                </div>
                            </div>

                            {/* Route Cards */}
                            <div className="space-y-3">
                                {sortedRoutes.map((route, index) => {
                                    const stress = getStressLabel(route.stressScore);
                                    const isSelected = route.id === selectedRouteId;
                                    const isBestQuiet = route.id === getBestRoute('quietest');

                                    return (
                                        <button
                                            key={route.id}
                                            onClick={() => onSelectRoute(route.id)}
                                            className={`w-full p-4 rounded-xl text-left transition-all ${isSelected
                                                ? 'bg-teal-500/20 border-2 border-teal-500'
                                                : 'bg-[var(--color-bg)] border-2 border-[var(--color-border)] hover:border-teal-500/50'
                                                }`}
                                        >
                                            <div className="flex items-start justify-between mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className="w-4 h-4 rounded-full"
                                                        style={{ backgroundColor: route.color }}
                                                    />
                                                    <span className="font-semibold text-[var(--color-text-primary)]">
                                                        {route.name}
                                                    </span>
                                                    {isBestQuiet && (
                                                        <span className="px-2 py-0.5 bg-green-500/20 text-green-500 text-xs rounded-full">
                                                            Recommended
                                                        </span>
                                                    )}
                                                </div>
                                                <span className={`text-sm font-medium ${stress.color}`}>
                                                    {stress.label}
                                                </span>
                                            </div>

                                            {/* Stats Grid */}
                                            <div className="grid grid-cols-4 gap-3 text-sm">
                                                <div>
                                                    <div className="text-[var(--color-text-tertiary)] text-xs">Distance</div>
                                                    <div className="font-medium text-[var(--color-text-primary)]">
                                                        {formatDistance(route.distance)}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[var(--color-text-tertiary)] text-xs">Duration</div>
                                                    <div className="font-medium text-[var(--color-text-primary)]">
                                                        {formatDuration(route.duration)}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[var(--color-text-tertiary)] text-xs">Stress</div>
                                                    <div className="font-medium text-[var(--color-text-primary)]">
                                                        {route.stressScore}%
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-[var(--color-text-tertiary)] text-xs">Quiet</div>
                                                    <div className="font-medium text-[var(--color-text-primary)]">
                                                        {route.quietPercentage}%
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Stress Bar */}
                                            <div className="mt-3">
                                                <div className="h-2 bg-[var(--color-border)] rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all"
                                                        style={{
                                                            width: `${100 - route.stressScore}%`,
                                                            backgroundColor: route.stressScore <= 30 ? '#22c55e' :
                                                                route.stressScore <= 50 ? '#14b8a6' :
                                                                    route.stressScore <= 70 ? '#eab308' : '#ef4444'
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Legend */}
                            <div className="p-3 bg-[var(--color-bg)] rounded-xl border border-[var(--color-border)]">
                                <div className="text-sm text-[var(--color-text-secondary)] mb-2">Understanding Stress Scores</div>
                                <div className="grid grid-cols-2 gap-2 text-xs text-[var(--color-text-primary)]">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-green-500" />
                                        <span>0-30%: Very Calm</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-teal-500" />
                                        <span>31-50%: Calm</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-yellow-500" />
                                        <span>51-70%: Moderate</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full bg-red-500" />
                                        <span>71-100%: Stressful</span>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
