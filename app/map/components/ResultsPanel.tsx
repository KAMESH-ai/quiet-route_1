'use client';

import NoiseTimeline from './NoiseTimeline';

interface RouteData {
    id: string;
    name: string;
    geojson: GeoJSON.LineString;
    distance_m: number;
    duration_s: number;
    stress: number;
    cost: number;
    stats: {
        samples_count: number;
        samples_in_hotspot_pct: number;
        top_hotspots_hit: Array<{ name: string; stress_contribution: number }>;
        road_stress_avg: number;
        hotspot_stress_avg: number;
    };
    isQuietest: boolean;
    isFastest: boolean;
}

interface RouteResponse {
    routes: RouteData[];
    selectedIndex: number;
}

interface ResultsPanelProps {
    routes: RouteResponse;
    selectedRouteIndex: number;
    onSelectRoute: (index: number) => void;
    onClose: () => void;
}

function formatDistance(meters: number): string {
    if (meters < 1000) {
        return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds: number): string {
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) {
        return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
}

function StressBar({ stress, max = 5 }: { stress: number; max?: number }) {
    const percentage = (stress / max) * 100;
    const level = stress < 1.5 ? 'low' : stress < 3 ? 'medium' : 'high';

    return (
        <div className="stress-bar">
            <div
                className={`stress-bar-fill ${level}`}
                style={{ width: `${Math.min(100, percentage)}%` }}
            />
        </div>
    );
}

// Route colors for the map — refined palette
export const routeColors = [
    '#0d9488', // teal (primary accent)
    '#10b981', // emerald
    '#f59e0b', // amber
    '#8b5cf6', // violet
    '#ec4899', // pink
];

function RouteCard({
    route,
    index,
    isSelected,
    onSelect,
}: {
    route: RouteData;
    index: number;
    isSelected: boolean;
    onSelect: () => void;
}) {
    return (
        <div
            onClick={onSelect}
            className={`route-card ${isSelected ? 'selected' : ''}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onSelect()}
            aria-pressed={isSelected}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div
                        className="w-3 h-3 rounded-full"
                        style={{
                            backgroundColor: routeColors[index % routeColors.length],
                            boxShadow: `0 0 0 2px white, 0 0 0 4px ${routeColors[index % routeColors.length]}40`
                        }}
                    />
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {route.name}
                    </span>
                </div>
                <div className="flex gap-1.5">
                    {route.isQuietest && (
                        <span className="badge badge-success">
                            <svg className="w-3 h-3 mr-0.5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Quietest
                        </span>
                    )}
                    {route.isFastest && !route.isQuietest && (
                        <span className="badge badge-warning">
                            ⚡ Fastest
                        </span>
                    )}
                </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                    <p className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">Distance</p>
                    <p className="text-xl font-semibold text-[var(--color-text-primary)] tracking-tight">
                        {formatDistance(route.distance_m)}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">Duration</p>
                    <p className="text-xl font-semibold text-[var(--color-text-primary)] tracking-tight">
                        {formatDuration(route.duration_s)}
                    </p>
                </div>
            </div>

            {/* Stress indicator */}
            <div className="mb-3">
                <div className="flex justify-between items-center mb-1.5">
                    <p className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">Stress Level</p>
                    <p className="text-xs font-semibold" style={{
                        color: route.stress < 1.5 ? 'var(--color-success)' : route.stress < 3 ? 'var(--color-warning)' : 'var(--color-error)'
                    }}>
                        {route.stress.toFixed(1)}/5
                    </p>
                </div>
                <StressBar stress={route.stress} />
            </div>

            {/* Meta info */}
            <p className="text-[11px] text-[var(--color-text-tertiary)]">
                {route.stats.samples_in_hotspot_pct}% near hotspots
            </p>

            {/* Expanded details when selected */}
            {isSelected && (
                <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
                    <NoiseTimeline
                        routeStress={route.stress}
                        duration_s={route.duration_s}
                        stats={route.stats}
                    />
                    <div className="mt-3 py-2 bg-[var(--color-accent-muted)] text-[var(--color-accent)] text-xs font-semibold rounded-lg text-center flex items-center justify-center gap-1.5">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Selected Route
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ResultsPanel({ routes, selectedRouteIndex, onSelectRoute, onClose }: ResultsPanelProps) {
    const allRoutes = routes.routes;
    const selectedRoute = allRoutes[selectedRouteIndex];

    if (!allRoutes || allRoutes.length === 0) {
        return null;
    }

    return (
        <div className="absolute top-20 right-4 z-30 w-[360px] max-h-[calc(100vh-6rem)]">
            <div className="glass-panel p-5 overflow-hidden flex flex-col max-h-[calc(100vh-6rem)]">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                            Route Options
                        </h2>
                        <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
                            {allRoutes.length} route{allRoutes.length > 1 ? 's' : ''} found
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="btn-icon w-8 h-8"
                        aria-label="Close results"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Route cards - scrollable */}
                <div className="space-y-3 overflow-y-auto flex-1 pr-1">
                    {allRoutes.map((route, index) => (
                        <RouteCard
                            key={route.id}
                            route={route}
                            index={index}
                            isSelected={index === selectedRouteIndex}
                            onSelect={() => onSelectRoute(index)}
                        />
                    ))}
                </div>

                {/* Hotspots along route */}
                {selectedRoute && selectedRoute.stats.top_hotspots_hit.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
                        <p className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2">
                            Hotspots Along Route
                        </p>
                        <ul className="space-y-1.5">
                            {selectedRoute.stats.top_hotspots_hit.slice(0, 3).map((hotspot, i) => (
                                <li key={i} className="flex items-center justify-between text-xs">
                                    <span className="text-[var(--color-text-secondary)] truncate flex-1 mr-2">{hotspot.name}</span>
                                    <span className="text-[var(--color-text-tertiary)] text-mono whitespace-nowrap">
                                        +{hotspot.stress_contribution.toFixed(1)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Route legend */}
                <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
                    <p className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2">
                        Map Legend
                    </p>
                    <div className="flex flex-wrap gap-3">
                        {allRoutes.map((route, index) => (
                            <div
                                key={route.id}
                                className={`flex items-center gap-1.5 text-xs ${index === selectedRouteIndex
                                    ? 'text-[var(--color-text-primary)] font-medium'
                                    : 'text-[var(--color-text-tertiary)]'
                                    }`}
                            >
                                <div
                                    className="rounded-full"
                                    style={{
                                        backgroundColor: routeColors[index % routeColors.length],
                                        width: index === selectedRouteIndex ? '10px' : '8px',
                                        height: index === selectedRouteIndex ? '10px' : '8px',
                                        opacity: index === selectedRouteIndex ? 1 : 0.6,
                                    }}
                                />
                                <span className="truncate max-w-[80px]">{route.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
