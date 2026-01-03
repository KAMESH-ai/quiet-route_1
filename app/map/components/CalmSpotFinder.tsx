'use client';

import { useState } from 'react';

interface CalmSpot {
    id: string;
    name: string;
    type: 'park' | 'temple' | 'library' | 'garden' | 'beach' | 'lake';
    lat: number;
    lng: number;
    distance_m?: number;
    description: string;
}

// Known calm spots in Tamil Nadu & Puducherry region
const CALM_SPOTS: CalmSpot[] = [
    // Chennai
    { id: '1', name: 'Guindy National Park', type: 'park', lat: 13.0067, lng: 80.2206, description: 'Urban forest sanctuary' },
    { id: '2', name: 'Theosophical Society Gardens', type: 'garden', lat: 13.0404, lng: 80.2672, description: 'Peaceful garden with ancient trees' },
    { id: '3', name: 'Semmozhi Poonga', type: 'garden', lat: 13.0612, lng: 80.2517, description: 'Botanical garden in the city' },
    { id: '4', name: 'Nageswara Rao Park', type: 'park', lat: 13.0402, lng: 80.2341, description: 'Quiet neighborhood park' },
    { id: '5', name: 'Elliot\'s Beach', type: 'beach', lat: 13.0002, lng: 80.2716, description: 'Calm beach stretch' },
    { id: '6', name: 'Kapaleeshwarar Temple', type: 'temple', lat: 13.0337, lng: 80.2692, description: 'Ancient temple, peaceful mornings' },
    { id: '7', name: 'Anna Centenary Library', type: 'library', lat: 13.0124, lng: 80.2420, description: 'Quiet reading spaces' },

    // Bangalore (for routes crossing)
    { id: '8', name: 'Cubbon Park', type: 'park', lat: 12.9763, lng: 77.5929, description: 'Green lung of Bangalore' },
    { id: '9', name: 'Lalbagh Botanical Garden', type: 'garden', lat: 12.9507, lng: 77.5848, description: 'Historic botanical garden' },
    { id: '10', name: 'Sankey Tank', type: 'lake', lat: 13.0110, lng: 77.5714, description: 'Peaceful lake for walks' },

    // Puducherry
    { id: '11', name: 'Botanical Garden Puducherry', type: 'garden', lat: 11.9340, lng: 79.8306, description: 'French-era garden' },
    { id: '12', name: 'Promenade Beach', type: 'beach', lat: 11.9340, lng: 79.8358, description: 'Quiet seaside promenade' },
    { id: '13', name: 'Auroville Matrimandir', type: 'temple', lat: 12.0069, lng: 79.8107, description: 'Meditation center' },

    // Coimbatore
    { id: '14', name: 'VOC Park', type: 'park', lat: 11.0011, lng: 76.9660, description: 'City center park' },
    { id: '15', name: 'Brookefields Lake', type: 'lake', lat: 11.0245, lng: 76.9540, description: 'Serene lake area' },

    // Madurai
    { id: '16', name: 'Vandiyur Mariamman Teppakulam', type: 'lake', lat: 9.9025, lng: 78.1350, description: 'Historic tank garden' },

    // Trichy
    { id: '17', name: 'Kallanai Garden', type: 'garden', lat: 10.8340, lng: 78.8216, description: 'Near ancient dam' },
];

interface CalmSpotFinderProps {
    currentLocation: { lat: number; lng: number } | null;
    onNavigate: (spot: CalmSpot) => void;
    isOpen: boolean;
    onClose: () => void;
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

const typeEmojis: Record<CalmSpot['type'], string> = {
    park: '🌳',
    temple: '🛕',
    library: '📚',
    garden: '🌺',
    beach: '🏖️',
    lake: '💧',
};

const typeLabels: Record<CalmSpot['type'], string> = {
    park: 'Park',
    temple: 'Temple',
    library: 'Library',
    garden: 'Garden',
    beach: 'Beach',
    lake: 'Lake',
};

export default function CalmSpotFinder({ currentLocation, onNavigate, isOpen, onClose }: CalmSpotFinderProps) {
    const [filterType, setFilterType] = useState<CalmSpot['type'] | 'all'>('all');

    if (!isOpen) return null;

    const spotsWithDistance = CALM_SPOTS.map(spot => ({
        ...spot,
        distance_m: currentLocation
            ? haversineDistance(currentLocation.lat, currentLocation.lng, spot.lat, spot.lng)
            : undefined
    })).sort((a, b) => (a.distance_m || Infinity) - (b.distance_m || Infinity));

    const filteredSpots = filterType === 'all'
        ? spotsWithDistance
        : spotsWithDistance.filter(s => s.type === filterType);

    const nearestSpots = filteredSpots.slice(0, 6);

    const formatDistance = (meters?: number): string => {
        if (!meters) return 'Set origin for distance';
        if (meters < 1000) return `${Math.round(meters)}m`;
        return `${(meters / 1000).toFixed(1)}km`;
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-h-[85vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                            <span className="text-xl">🧘</span>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                                Find Calm Spot
                            </h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">
                                {currentLocation ? 'Sorted by distance from origin' : 'Set origin to see distances'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="btn-icon w-8 h-8"
                        aria-label="Close"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Filter pills */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                    <button
                        onClick={() => setFilterType('all')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all duration-150 ${filterType === 'all'
                                ? 'bg-[var(--color-accent)] text-white'
                                : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-accent)]'
                            }`}
                    >
                        All
                    </button>
                    {(Object.keys(typeEmojis) as CalmSpot['type'][]).map(type => (
                        <button
                            key={type}
                            onClick={() => setFilterType(type)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all duration-150 ${filterType === type
                                    ? 'bg-[var(--color-accent)] text-white'
                                    : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-accent)]'
                                }`}
                        >
                            {typeEmojis[type]} {typeLabels[type]}
                        </button>
                    ))}
                </div>

                {/* Spots list - scrollable */}
                <div className="overflow-y-auto flex-1 -mx-1 px-1 space-y-2 mb-4">
                    {nearestSpots.map((spot, index) => (
                        <button
                            key={spot.id}
                            onClick={() => onNavigate(spot)}
                            className="w-full flex items-center gap-3 p-3 rounded-lg border border-[var(--color-border)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-muted)] transition-all duration-150 text-left group"
                        >
                            <div className="w-11 h-11 rounded-xl bg-[var(--color-bg)] flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                                {typeEmojis[spot.type]}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                    {index === 0 && currentLocation && (
                                        <span className="badge badge-success text-[10px]">Nearest</span>
                                    )}
                                    <span className="font-medium text-sm text-[var(--color-text-primary)] truncate">
                                        {spot.name}
                                    </span>
                                </div>
                                <p className="text-xs text-[var(--color-text-tertiary)] truncate">{spot.description}</p>
                                <p className="text-xs font-medium text-[var(--color-accent)] mt-0.5">
                                    {formatDistance(spot.distance_m)}
                                </p>
                            </div>
                            <svg className="w-5 h-5 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-accent)] group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    ))}

                    {nearestSpots.length === 0 && (
                        <div className="text-center py-8 text-[var(--color-text-tertiary)]">
                            <p className="text-3xl mb-2">🔍</p>
                            <p className="text-sm">No spots found for this filter</p>
                        </div>
                    )}
                </div>

                {/* Encouragement */}
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-center">
                    <p className="text-sm text-emerald-700">
                        💚 Take your time. It's okay to need a quiet moment.
                    </p>
                </div>
            </div>
        </div>
    );
}

export { CALM_SPOTS };
export type { CalmSpot };
