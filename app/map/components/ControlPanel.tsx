'use client';

import { useState } from 'react';

export type TransportMode = 'car' | 'bike' | 'walking';

interface ControlPanelProps {
    startPoint: { lat: number; lng: number } | null;
    endPoint: { lat: number; lng: number } | null;
    mode: 'fastest' | 'quietest';
    transportMode: TransportMode;
    sensitivity: number;
    clickMode: 'start' | 'end' | 'report';
    loading: boolean;
    onModeChange: (mode: 'fastest' | 'quietest') => void;
    onTransportModeChange: (mode: TransportMode) => void;
    onSensitivityChange: (value: number) => void;
    onSwap: () => void;
    onClear: () => void;
    onComputeRoute: () => void;
    onReportClick: () => void;
}

export default function ControlPanel({
    startPoint,
    endPoint,
    mode,
    transportMode,
    sensitivity,
    loading,
    onModeChange,
    onTransportModeChange,
    onSensitivityChange,
    onSwap,
    onClear,
    onComputeRoute,
    onReportClick,
}: ControlPanelProps) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <div
            className={`absolute top-24 left-4 z-40 transition-all duration-300 ease-out ${isCollapsed ? 'w-auto' : 'w-80'
                }`}
        >
            {/* Main Panel */}
            <div className="glass-panel p-5">
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-base font-semibold text-[var(--color-text-primary)] tracking-tight">
                                QuietRoute
                            </h1>
                            <p className="text-[11px] text-[var(--color-text-tertiary)]">Sensory-safe navigation</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        className="btn-icon w-8 h-8"
                        aria-label={isCollapsed ? 'Expand panel' : 'Collapse panel'}
                    >
                        <svg className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                </div>

                {!isCollapsed && (
                    <>
                        {/* Points display */}
                        <div className="space-y-2.5 mb-5">
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">Origin</p>
                                    <p className="text-sm text-[var(--color-text-primary)] truncate">
                                        {startPoint
                                            ? `${startPoint.lat.toFixed(4)}, ${startPoint.lng.toFixed(4)}`
                                            : 'Click map to set'}
                                    </p>
                                </div>
                            </div>

                            {/* Swap button between points */}
                            <div className="flex justify-center -my-1">
                                <button
                                    onClick={onSwap}
                                    disabled={!startPoint || !endPoint}
                                    className="btn-icon w-7 h-7 rounded-full disabled:opacity-30"
                                    aria-label="Swap start and end"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                                    </svg>
                                </button>
                            </div>

                            <div className="flex items-center gap-3 p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                                <div className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-4 ring-rose-500/20" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">Destination</p>
                                    <p className="text-sm text-[var(--color-text-primary)] truncate">
                                        {endPoint
                                            ? `${endPoint.lat.toFixed(4)}, ${endPoint.lng.toFixed(4)}`
                                            : 'Click map to set'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Transport mode */}
                        <div className="mb-5">
                            <label className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2 block">
                                Transport
                            </label>
                            <div className="segmented-control">
                                {[
                                    { id: 'car', icon: '🚗', label: 'Car' },
                                    { id: 'bike', icon: '🏍️', label: 'Bike' },
                                    { id: 'walking', icon: '🚶', label: 'Walk' },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => onTransportModeChange(t.id as TransportMode)}
                                        className={`segmented-control-item ${transportMode === t.id ? 'active' : ''}`}
                                        aria-pressed={transportMode === t.id}
                                    >
                                        <span className="mr-1">{t.icon}</span>
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Route mode */}
                        <div className="mb-5">
                            <label className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2 block">
                                Priority
                            </label>
                            <div className="segmented-control">
                                <button
                                    onClick={() => onModeChange('fastest')}
                                    className={`segmented-control-item ${mode === 'fastest' ? 'active' : ''}`}
                                    aria-pressed={mode === 'fastest'}
                                >
                                    <span className="mr-1">⚡</span>
                                    Fastest
                                </button>
                                <button
                                    onClick={() => onModeChange('quietest')}
                                    className={`segmented-control-item ${mode === 'quietest' ? 'active' : ''}`}
                                    aria-pressed={mode === 'quietest'}
                                >
                                    <span className="mr-1">🧘</span>
                                    Quietest
                                </button>
                            </div>
                        </div>

                        {/* Sensitivity slider */}
                        <div className="mb-6">
                            <div className="flex justify-between items-center mb-3">
                                <label className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">
                                    Sensitivity
                                </label>
                                <span className="text-xs font-semibold text-[var(--color-accent)] bg-[var(--color-accent-muted)] px-2 py-0.5 rounded-full">
                                    {sensitivity < 0.3 ? 'Low' : sensitivity < 0.7 ? 'Medium' : 'High'}
                                </span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={sensitivity}
                                onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
                                className="slider"
                                aria-label="Sensitivity level"
                            />
                            <div className="flex justify-between text-[10px] text-[var(--color-text-tertiary)] mt-1.5">
                                <span>Speed priority</span>
                                <span>Calm priority</span>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="space-y-2.5">
                            <button
                                onClick={onComputeRoute}
                                disabled={!startPoint || !endPoint || loading}
                                className="btn-primary w-full py-3"
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner" />
                                        <span>Computing...</span>
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                        </svg>
                                        <span>Find Route</span>
                                    </>
                                )}
                            </button>

                            <div className="flex gap-2">
                                <button
                                    onClick={onClear}
                                    disabled={!startPoint && !endPoint}
                                    className="btn-secondary flex-1"
                                >
                                    Clear
                                </button>
                                <button
                                    onClick={onReportClick}
                                    className="btn-ghost flex-1 text-[var(--color-warning)]"
                                >
                                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                    Report
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
