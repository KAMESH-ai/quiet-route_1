'use client';

// Skeleton components for loading states

export function SkeletonPulse({ className = '' }: { className?: string }) {
    return (
        <div className={`animate-pulse bg-[var(--color-border)] rounded ${className}`} />
    );
}

export function SkeletonRouteCard() {
    return (
        <div className="route-card">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <SkeletonPulse className="w-3 h-3 rounded-full" />
                    <SkeletonPulse className="w-24 h-4" />
                </div>
                <div className="flex gap-1.5">
                    <SkeletonPulse className="w-16 h-5 rounded-full" />
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-3">
                {[1, 2, 3].map((i) => (
                    <div key={i}>
                        <SkeletonPulse className="w-12 h-3 mb-1" />
                        <SkeletonPulse className="w-16 h-5" />
                    </div>
                ))}
            </div>

            <div className="mb-3">
                <SkeletonPulse className="w-20 h-3 mb-2" />
                <SkeletonPulse className="w-full h-1.5 rounded-full" />
            </div>
        </div>
    );
}

export function SkeletonControlPanel() {
    return (
        <div className="glass-panel p-5 w-80">
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                    <SkeletonPulse className="w-9 h-9 rounded-xl" />
                    <div>
                        <SkeletonPulse className="w-24 h-4 mb-1" />
                        <SkeletonPulse className="w-32 h-3" />
                    </div>
                </div>
                <SkeletonPulse className="w-8 h-8 rounded-md" />
            </div>

            {/* Points */}
            <div className="space-y-2.5 mb-5">
                <div className="p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                    <SkeletonPulse className="w-16 h-3 mb-1" />
                    <SkeletonPulse className="w-full h-4" />
                </div>
                <div className="p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                    <SkeletonPulse className="w-20 h-3 mb-1" />
                    <SkeletonPulse className="w-full h-4" />
                </div>
            </div>

            {/* Controls */}
            <div className="mb-5">
                <SkeletonPulse className="w-20 h-3 mb-2" />
                <SkeletonPulse className="w-full h-10 rounded-md" />
            </div>

            <div className="mb-5">
                <SkeletonPulse className="w-16 h-3 mb-2" />
                <SkeletonPulse className="w-full h-10 rounded-md" />
            </div>

            {/* Button */}
            <SkeletonPulse className="w-full h-12 rounded-md" />
        </div>
    );
}

export function SkeletonResultsPanel() {
    return (
        <div className="glass-panel p-5 w-96">
            <div className="flex items-center justify-between mb-4">
                <SkeletonPulse className="w-32 h-5" />
                <SkeletonPulse className="w-8 h-8 rounded-md" />
            </div>

            <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                    <SkeletonRouteCard key={i} />
                ))}
            </div>
        </div>
    );
}

export function SkeletonMap() {
    return (
        <div className="w-full h-full bg-[var(--color-bg)] flex items-center justify-center">
            <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--color-border)] animate-pulse flex items-center justify-center">
                    <svg className="w-8 h-8 text-[var(--color-text-tertiary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                </div>
                <SkeletonPulse className="w-32 h-4 mx-auto mb-2" />
                <SkeletonPulse className="w-48 h-3 mx-auto" />
            </div>
        </div>
    );
}
