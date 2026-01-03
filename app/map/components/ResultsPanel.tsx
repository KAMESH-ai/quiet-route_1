'use client';

interface RouteData {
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
}

interface RouteResponse {
    fast: RouteData | null;
    quiet: RouteData | null;
    chosen: 'fast' | 'quiet';
}

interface ResultsPanelProps {
    routes: RouteResponse;
    onClose: () => void;
}

function formatDistance(meters: number): string {
    if (meters < 1000) {
        return `${Math.round(meters)} m`;
    }
    return `${(meters / 1000).toFixed(2)} km`;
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
    const color = stress < 1.5 ? 'bg-green-500' : stress < 3 ? 'bg-yellow-500' : 'bg-red-500';

    return (
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
                className={`h-full ${color} transition-all duration-300`}
                style={{ width: `${Math.min(100, percentage)}%` }}
            />
        </div>
    );
}

function RouteCard({
    route,
    type,
    isChosen
}: {
    route: RouteData;
    type: 'fast' | 'quiet';
    isChosen: boolean;
}) {
    const isFast = type === 'fast';

    return (
        <div className={`p-4 rounded-lg border-2 ${isChosen
                ? isFast ? 'border-gray-400 bg-gray-50' : 'border-blue-500 bg-blue-50'
                : 'border-gray-200 bg-white'
            }`}>
            <div className="flex items-center justify-between mb-2">
                <h4 className={`font-semibold ${isFast ? 'text-gray-700' : 'text-blue-700'}`}>
                    {isFast ? '🚀 Fastest Route' : '🧘 Quietest Route'}
                </h4>
                {isChosen && (
                    <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                        Recommended
                    </span>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                    <p className="text-xs text-gray-500">Distance</p>
                    <p className="text-lg font-semibold text-gray-900">
                        {formatDistance(route.distance_m)}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-gray-500">Duration</p>
                    <p className="text-lg font-semibold text-gray-900">
                        {formatDuration(route.duration_s)}
                    </p>
                </div>
            </div>

            <div className="mb-3">
                <div className="flex justify-between items-center mb-1">
                    <p className="text-xs text-gray-500">Stress Level</p>
                    <p className="text-sm font-medium text-gray-700">
                        {route.stress.toFixed(1)} / 5
                    </p>
                </div>
                <StressBar stress={route.stress} />
            </div>

            <div className="text-xs text-gray-500">
                <p>Route cost: {route.cost.toLocaleString()}</p>
                <p>{route.stats.samples_in_hotspot_pct}% near hotspots</p>
            </div>
        </div>
    );
}

export default function ResultsPanel({ routes, onClose }: ResultsPanelProps) {
    const quietRoute = routes.quiet;
    const fastRoute = routes.fast;

    // Calculate comparison stats
    const stressDiff = fastRoute && quietRoute
        ? ((fastRoute.stress - quietRoute.stress) / fastRoute.stress * 100).toFixed(0)
        : null;

    const distanceDiff = fastRoute && quietRoute
        ? ((quietRoute.distance_m - fastRoute.distance_m) / fastRoute.distance_m * 100).toFixed(0)
        : null;

    return (
        <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-4 z-40 w-80 max-h-[calc(100vh-2rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Route Results</h3>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-gray-600"
                >
                    ✕
                </button>
            </div>

            {/* Route comparison summary */}
            {stressDiff && distanceDiff && Number(stressDiff) > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                    <p className="text-sm text-blue-800">
                        <strong>Why the quieter route?</strong>
                    </p>
                    <ul className="text-sm text-blue-700 mt-1 space-y-1">
                        <li>• {stressDiff}% less stress exposure</li>
                        <li>• {quietRoute?.stats.samples_in_hotspot_pct}% less time near hotspots</li>
                        {Number(distanceDiff) > 0 && (
                            <li>• Only {distanceDiff}% longer distance</li>
                        )}
                    </ul>
                </div>
            )}

            {/* Route cards */}
            <div className="space-y-3">
                {quietRoute && (
                    <RouteCard
                        route={quietRoute}
                        type="quiet"
                        isChosen={routes.chosen === 'quiet'}
                    />
                )}
                {fastRoute && (
                    <RouteCard
                        route={fastRoute}
                        type="fast"
                        isChosen={routes.chosen === 'fast'}
                    />
                )}
            </div>

            {/* Top hotspots avoided */}
            {quietRoute && quietRoute.stats.top_hotspots_hit.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-sm font-medium text-gray-700 mb-2">Hotspots Along Route:</p>
                    <ul className="text-xs text-gray-600 space-y-1">
                        {quietRoute.stats.top_hotspots_hit.map((hotspot, i) => (
                            <li key={i} className="flex justify-between">
                                <span>{hotspot.name}</span>
                                <span className="text-gray-400">
                                    stress: {hotspot.stress_contribution.toFixed(1)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Legend for route lines */}
            <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 mb-2">Map Legend:</p>
                <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center">
                        <div className="w-8 h-1 bg-blue-500 mr-2"></div>
                        <span>Quiet</span>
                    </div>
                    <div className="flex items-center">
                        <div className="w-8 h-1 bg-gray-400 mr-2" style={{
                            backgroundImage: 'repeating-linear-gradient(90deg, #9CA3AF 0, #9CA3AF 4px, transparent 4px, transparent 8px)'
                        }}></div>
                        <span>Fast</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
