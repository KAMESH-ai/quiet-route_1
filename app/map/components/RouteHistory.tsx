'use client';

import { useLocalStorage } from '@/lib/hooks/useLocalStorage';

export interface RouteHistoryItem {
    id: string;
    startName: string;
    endName: string;
    start: { lat: number; lng: number };
    end: { lat: number; lng: number };
    mode: 'fastest' | 'quietest';
    transportMode: 'car' | 'bike' | 'walking';
    distance_m: number;
    duration_s: number;
    stress: number;
    timestamp: number;
}

interface RouteHistoryProps {
    onSelectRoute: (route: RouteHistoryItem) => void;
    isOpen: boolean;
    onClose: () => void;
}

function formatDistance(meters: number): string {
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
}

function formatTimeAgo(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
}

export default function RouteHistory({ onSelectRoute, isOpen, onClose }: RouteHistoryProps) {
    const [history, setHistory] = useLocalStorage<RouteHistoryItem[]>('quietroute-history', []);

    if (!isOpen) return null;

    const handleClearHistory = () => {
        setHistory([]);
    };

    const handleDeleteItem = (id: string) => {
        setHistory(prev => prev.filter(item => item.id !== id));
    };

    const transportIcons = {
        car: '🚗',
        bike: '🏍️',
        walking: '🚶',
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Route History</h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">{history.length} routes saved</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="btn-icon w-8 h-8">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* History List */}
                <div className="space-y-2 max-h-96 overflow-y-auto mb-4">
                    {history.length === 0 ? (
                        <div className="text-center py-8 text-[var(--color-text-tertiary)]">
                            <span className="text-4xl mb-3 block">🕐</span>
                            <p className="text-sm">No route history yet</p>
                            <p className="text-xs mt-1">Your computed routes will appear here</p>
                        </div>
                    ) : (
                        history.slice().reverse().map((item) => (
                            <div
                                key={item.id}
                                className="group p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-[var(--color-accent)] cursor-pointer transition-all"
                                onClick={() => onSelectRoute(item)}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-base">{transportIcons[item.transportMode]}</span>
                                            <span className={`badge ${item.mode === 'quietest' ? 'badge-success' : 'badge-warning'}`}>
                                                {item.mode === 'quietest' ? '🧘 Quiet' : '⚡ Fast'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-sm text-[var(--color-text-primary)]">
                                            <span className="truncate max-w-[120px]">{item.startName}</span>
                                            <svg className="w-4 h-4 text-[var(--color-text-tertiary)] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                            </svg>
                                            <span className="truncate max-w-[120px]">{item.endName}</span>
                                        </div>
                                        <div className="flex items-center gap-3 mt-1.5 text-xs text-[var(--color-text-tertiary)]">
                                            <span>{formatDistance(item.distance_m)}</span>
                                            <span>•</span>
                                            <span>{formatDuration(item.duration_s)}</span>
                                            <span>•</span>
                                            <span>{formatTimeAgo(item.timestamp)}</span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteItem(item.id);
                                        }}
                                        className="btn-icon w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                        title="Delete"
                                    >
                                        <svg className="w-3.5 h-3.5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Clear All Button */}
                {history.length > 0 && (
                    <button onClick={handleClearHistory} className="btn-ghost w-full text-rose-500">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Clear All History
                    </button>
                )}
            </div>
        </div>
    );
}
