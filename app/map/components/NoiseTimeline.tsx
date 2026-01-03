'use client';

interface NoiseTimelineProps {
    routeStress: number;
    duration_s: number;
    stats: {
        samples_count: number;
        samples_in_hotspot_pct: number;
        road_stress_avg: number;
        hotspot_stress_avg: number;
    };
}

export default function NoiseTimeline({ routeStress, duration_s, stats }: NoiseTimelineProps) {
    // Generate a simulated noise profile along the route
    const segments = 10;
    const noiseProfile: number[] = [];

    // Create a realistic-looking noise profile
    const baseNoise = routeStress;
    for (let i = 0; i < segments; i++) {
        const variation = Math.sin(i * 0.8) * 0.5 + Math.cos(i * 1.2) * 0.3;
        const noise = Math.max(0, Math.min(5, baseNoise + variation + (stats.road_stress_avg * (i % 3 === 0 ? 1 : 0.5))));
        noiseProfile.push(noise);
    }

    const getNoiseColor = (level: number): string => {
        if (level < 1) return '#10b981'; // emerald
        if (level < 2) return '#84cc16'; // lime
        if (level < 3) return '#eab308'; // yellow
        if (level < 4) return '#f97316'; // orange
        return '#ef4444'; // red
    };

    const getNoiseLabel = (level: number): string => {
        if (level < 1) return 'Very Quiet';
        if (level < 2) return 'Quiet';
        if (level < 3) return 'Moderate';
        if (level < 4) return 'Loud';
        return 'Very Loud';
    };

    const formatDuration = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        if (mins < 60) return `${mins}m`;
        const hrs = Math.floor(mins / 60);
        const remainingMins = mins % 60;
        return `${hrs}h ${remainingMins}m`;
    };

    const segmentDuration = duration_s / segments;

    return (
        <div className="rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] p-3">
            <div className="flex items-center justify-between mb-2.5">
                <span className="text-[10px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">
                    Noise Preview
                </span>
                <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{
                        backgroundColor: getNoiseColor(routeStress) + '20',
                        color: getNoiseColor(routeStress)
                    }}
                >
                    {getNoiseLabel(routeStress)}
                </span>
            </div>

            {/* Timeline bar */}
            <div className="flex h-6 rounded-md overflow-hidden mb-2 gap-0.5">
                {noiseProfile.map((noise, index) => (
                    <div
                        key={index}
                        className="flex-1 relative group cursor-pointer transition-all duration-150 hover:scale-y-110 rounded-sm"
                        style={{ backgroundColor: getNoiseColor(noise) }}
                    >
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 bg-[var(--color-text-primary)] text-[var(--color-text-inverse)] text-[10px] rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none shadow-lg">
                            {formatDuration(segmentDuration * index)} — {getNoiseLabel(noise)}
                        </div>
                    </div>
                ))}
            </div>

            {/* Time markers */}
            <div className="flex justify-between text-[10px] text-[var(--color-text-tertiary)]">
                <span>Start</span>
                <span>{formatDuration(duration_s / 2)}</span>
                <span>{formatDuration(duration_s)}</span>
            </div>

            {/* Hotspot warning if applicable */}
            {stats.samples_in_hotspot_pct > 0 && (
                <div className="mt-2.5 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-md px-2.5 py-1.5 flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>{stats.samples_in_hotspot_pct}% passes through hotspots</span>
                </div>
            )}
        </div>
    );
}
