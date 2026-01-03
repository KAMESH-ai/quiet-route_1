'use client';

import { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Circle, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { DEMO_CONFIG } from '@/lib/env';
import { useGeolocation } from '@/lib/hooks/useGeolocation';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import ControlPanel, { TransportMode } from './components/ControlPanel';
import ResultsPanel, { routeColors } from './components/ResultsPanel';
import ReportModal from './components/ReportModal';
import Legend from './components/Legend';
import SensoryProfile, { SensoryTriggers, defaultTriggers } from './components/SensoryProfile';
import CalmSpotFinder, { CalmSpot } from './components/CalmSpotFinder';
import SavedPlaces, { SavedPlace } from './components/SavedPlaces';
import RouteHistory, { RouteHistoryItem } from './components/RouteHistory';
import ShareRoute from './components/ShareRoute';
import WeatherWidget from './components/WeatherWidget';
import TimeAwareness from './components/TimeAwareness';
import ThemeToggle from './components/ThemeToggle';
import { SkeletonRouteCard } from './components/Skeletons';
import BreathingExercise from './components/BreathingExercise';
import AccessibilitySettings from './components/AccessibilitySettings';
import RouteComparison from './components/RouteComparison';
import NoiseExposureLog from './components/NoiseExposureLog';

// Refined marker icons with the new design system
const createIcon = (color: string, isStart: boolean) => {
    return L.divIcon({
        className: 'custom-marker',
        html: `
            <div style="
                position: relative;
                width: 32px;
                height: 32px;
            ">
                <div style="
                    position: absolute;
                    inset: 0;
                    background: ${color};
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15), 0 2px 4px rgba(0,0,0,0.1);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                ">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        ${isStart
                ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/>'
                : '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'
            }
                    </svg>
                </div>
            </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });
};

const startIcon = createIcon('#10b981', true);
const endIcon = createIcon('#ef4444', false);

interface LatLng {
    lat: number;
    lng: number;
}

interface Hotspot {
    id: string;
    name: string;
    category: string;
    severity: number;
    lat: number;
    lng: number;
    radius_m: number;
    source: string;
}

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

// Category colors for hotspots — refined palette
const categoryColors: Record<string, string> = {
    noise: '#f59e0b',
    construction: '#ef4444',
    crime: '#8b5cf6',
    lighting: '#64748b',
    other: '#3b82f6',
};

// Map click handler component
function MapClickHandler({
    onClick,
    clickMode
}: {
    onClick: (latlng: LatLng) => void;
    clickMode: 'start' | 'end' | 'report';
}) {
    useMapEvents({
        click(e) {
            onClick({ lat: e.latlng.lat, lng: e.latlng.lng });
        },
    });
    return null;
}

// Map bounds setter
function MapBoundsSetter() {
    const map = useMap();

    useEffect(() => {
        const [minLng, minLat, maxLng, maxLat] = DEMO_CONFIG.BBOX;
        map.fitBounds([[minLat, minLng], [maxLat, maxLng]]);
    }, [map]);

    return null;
}

export default function MapClient() {
    const [startPoint, setStartPoint] = useState<LatLng | null>(null);
    const [endPoint, setEndPoint] = useState<LatLng | null>(null);
    const [clickMode, setClickMode] = useState<'start' | 'end' | 'report'>('start');
    const [mode, setMode] = useState<'fastest' | 'quietest'>('quietest');
    const [transportMode, setTransportMode] = useState<TransportMode>('car');
    const [sensitivity, setSensitivity] = useState(0.6);
    const [hotspots, setHotspots] = useState<Hotspot[]>([]);
    const [routes, setRoutes] = useState<RouteResponse | null>(null);
    const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showReportModal, setShowReportModal] = useState(false);
    const [reportLocation, setReportLocation] = useState<LatLng | null>(null);
    const [toast, setToast] = useState<string | null>(null);

    // New feature states
    const [showSensoryProfile, setShowSensoryProfile] = useState(false);
    const [sensoryTriggers, setSensoryTriggers] = useState<SensoryTriggers>(defaultTriggers);
    const [showCalmSpotFinder, setShowCalmSpotFinder] = useState(false);

    // Additional feature states
    const [showSavedPlaces, setShowSavedPlaces] = useState(false);
    const [showRouteHistory, setShowRouteHistory] = useState(false);
    const [showShareRoute, setShowShareRoute] = useState(false);
    const [routeHistory, setRouteHistory] = useLocalStorage<RouteHistoryItem[]>('quietroute-history', []);

    // New feature states
    const [showBreathingExercise, setShowBreathingExercise] = useState(false);
    const [showAccessibility, setShowAccessibility] = useState(false);
    const [showRouteComparison, setShowRouteComparison] = useState(false);
    const [showNoiseLog, setShowNoiseLog] = useState(false);

    // Geolocation hook
    const geolocation = useGeolocation();

    // Fetch hotspots on mount
    useEffect(() => {
        async function fetchHotspots() {
            try {
                const bbox = DEMO_CONFIG.BBOX.join(',');
                const response = await fetch(`/api/hotspots?bbox=${bbox}`);
                const data = await response.json();
                if (data.hotspots) {
                    setHotspots(data.hotspots);
                }
            } catch (err) {
                console.error('Failed to fetch hotspots:', err);
            }
        }
        fetchHotspots();
    }, []);

    // Handle map click
    const handleMapClick = useCallback((latlng: LatLng) => {
        if (clickMode === 'report') {
            setReportLocation(latlng);
            setShowReportModal(true);
            setClickMode('start');
        } else if (clickMode === 'start') {
            setStartPoint(latlng);
            setClickMode('end');
            setRoutes(null);
        } else {
            setEndPoint(latlng);
            setClickMode('start');
            setRoutes(null);
        }
    }, [clickMode]);

    // Swap start and end
    const handleSwap = () => {
        const temp = startPoint;
        setStartPoint(endPoint);
        setEndPoint(temp);
        setRoutes(null);
    };

    // Clear points
    const handleClear = () => {
        setStartPoint(null);
        setEndPoint(null);
        setRoutes(null);
        setSelectedRouteIndex(0);
        setClickMode('start');
        setError(null);
    };

    // Compute route
    const handleComputeRoute = async () => {
        if (!startPoint || !endPoint) {
            setError('Please set both start and end points');
            return;
        }

        setLoading(true);
        setError(null);
        setSelectedRouteIndex(0); // Reset to quietest route

        try {
            const response = await fetch('/api/route', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    start: startPoint,
                    end: endPoint,
                    mode,
                    sensitivity,
                    transportMode,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.error || 'Failed to compute route');
            }

            setRoutes(data);

            // Save to route history
            if (data.routes && data.routes.length > 0) {
                const selectedRoute = data.routes[0];
                const historyItem: RouteHistoryItem = {
                    id: `route-${Date.now()}`,
                    startName: `${startPoint.lat.toFixed(4)}, ${startPoint.lng.toFixed(4)}`,
                    endName: `${endPoint.lat.toFixed(4)}, ${endPoint.lng.toFixed(4)}`,
                    start: startPoint,
                    end: endPoint,
                    mode,
                    transportMode,
                    distance_m: selectedRoute.distance_m,
                    duration_s: selectedRoute.duration_s,
                    stress: selectedRoute.stress,
                    timestamp: Date.now(),
                };
                setRouteHistory(prev => [...prev.slice(-19), historyItem]); // Keep last 20
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    // Handle geolocation
    const handleUseMyLocation = useCallback(() => {
        geolocation.getCurrentPosition();
    }, [geolocation]);

    // Update start point when geolocation succeeds
    useEffect(() => {
        if (geolocation.latitude && geolocation.longitude && !geolocation.loading) {
            setStartPoint({ lat: geolocation.latitude, lng: geolocation.longitude });
            setClickMode('end');
            setToast('📍 Location set as start point');
            setTimeout(() => setToast(null), 3000);
        }
    }, [geolocation.latitude, geolocation.longitude, geolocation.loading]);

    // Handle saved place selection
    const handleSavedPlaceStart = (place: SavedPlace) => {
        setStartPoint({ lat: place.lat, lng: place.lng });
        setClickMode('end');
        setShowSavedPlaces(false);
        setToast(`📍 ${place.name} set as start`);
        setTimeout(() => setToast(null), 3000);
    };

    const handleSavedPlaceEnd = (place: SavedPlace) => {
        setEndPoint({ lat: place.lat, lng: place.lng });
        setShowSavedPlaces(false);
        setToast(`📍 ${place.name} set as destination`);
        setTimeout(() => setToast(null), 3000);
    };

    // Handle history route selection
    const handleHistoryRoute = (item: RouteHistoryItem) => {
        setStartPoint(item.start);
        setEndPoint(item.end);
        setMode(item.mode);
        setTransportMode(item.transportMode);
        setShowRouteHistory(false);
        setToast('Route loaded from history');
        setTimeout(() => setToast(null), 3000);
    };

    // Convert routes to comparison format
    const getRoutesForComparison = () => {
        if (!routes?.routes) return [];
        return routes.routes.map((route, index) => ({
            id: route.id,
            name: route.name,
            distance: route.distance_m,
            duration: route.duration_s,
            stressScore: route.stress,
            quietPercentage: Math.round(100 - route.stats.samples_in_hotspot_pct),
            color: routeColors[index % routeColors.length]
        }));
    };

    // Handle report submission
    const handleReportSubmit = async (report: {
        category: string;
        severity: number;
        note?: string;
    }) => {
        if (!reportLocation) return;

        try {
            const response = await fetch('/api/report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...report,
                    lat: reportLocation.lat,
                    lng: reportLocation.lng,
                }),
            });

            if (response.ok) {
                const data = await response.json();
                // Add to local hotspots
                setHotspots(prev => [...prev, {
                    id: data.report.id,
                    name: `User Report: ${report.category}`,
                    category: report.category,
                    severity: report.severity,
                    lat: reportLocation.lat,
                    lng: reportLocation.lng,
                    radius_m: 50,
                    source: 'user',
                }]);
                setToast('Thanks! Your report has been added.');
                setTimeout(() => setToast(null), 3000);
            }
        } catch (err) {
            console.error('Failed to submit report:', err);
            setError('Failed to submit report');
        }

        setShowReportModal(false);
        setReportLocation(null);
    };

    // Convert route geometry to Leaflet format
    const getRouteCoords = (geojson: GeoJSON.LineString): [number, number][] => {
        return geojson.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]);
    };

    return (
        <div className="h-screen w-full relative">
            {/* Map */}
            <MapContainer
                center={[DEMO_CONFIG.CENTER.lat, DEMO_CONFIG.CENTER.lng]}
                zoom={DEMO_CONFIG.ZOOM}
                className="h-full w-full"
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapBoundsSetter />
                <MapClickHandler onClick={handleMapClick} clickMode={clickMode} />

                {/* Hotspots */}
                {hotspots.map((hotspot) => (
                    <Circle
                        key={hotspot.id}
                        center={[hotspot.lat, hotspot.lng]}
                        radius={hotspot.radius_m}
                        pathOptions={{
                            color: categoryColors[hotspot.category] || '#3B82F6',
                            fillColor: categoryColors[hotspot.category] || '#3B82F6',
                            fillOpacity: 0.2 + (hotspot.severity / 10),
                            weight: 2,
                        }}
                    />
                ))}

                {/* Start marker */}
                {startPoint && (
                    <Marker position={[startPoint.lat, startPoint.lng]} icon={startIcon} />
                )}

                {/* End marker */}
                {endPoint && (
                    <Marker position={[endPoint.lat, endPoint.lng]} icon={endIcon} />
                )}

                {/* All routes - render non-selected first, then selected on top */}
                {routes?.routes && routes.routes.map((route, index) => {
                    if (index === selectedRouteIndex) return null; // Skip selected, render last
                    return (
                        <Polyline
                            key={route.id}
                            positions={getRouteCoords(route.geojson)}
                            pathOptions={{
                                color: routeColors[index % routeColors.length],
                                weight: 3,
                                opacity: 0.4,
                                dashArray: '8, 8',
                            }}
                        />
                    );
                })}

                {/* Selected route (rendered last to be on top) */}
                {routes?.routes && routes.routes[selectedRouteIndex] && (
                    <Polyline
                        positions={getRouteCoords(routes.routes[selectedRouteIndex].geojson)}
                        pathOptions={{
                            color: routeColors[selectedRouteIndex % routeColors.length],
                            weight: 6,
                            opacity: 0.9,
                        }}
                    />
                )}
            </MapContainer>

            {/* Control Panel */}
            <ControlPanel
                startPoint={startPoint}
                endPoint={endPoint}
                mode={mode}
                transportMode={transportMode}
                sensitivity={sensitivity}
                clickMode={clickMode}
                loading={loading}
                onModeChange={setMode}
                onTransportModeChange={setTransportMode}
                onSensitivityChange={setSensitivity}
                onSwap={handleSwap}
                onClear={handleClear}
                onComputeRoute={handleComputeRoute}
                onReportClick={() => setClickMode('report')}
            />

            {/* Results Panel */}
            {routes && (
                <ResultsPanel
                    routes={routes}
                    selectedRouteIndex={selectedRouteIndex}
                    onSelectRoute={setSelectedRouteIndex}
                    onClose={() => {
                        setRoutes(null);
                        setSelectedRouteIndex(0);
                    }}
                />
            )}

            {/* Legend */}
            <Legend />

            {/* Error display */}
            {error && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50">
                    <div className="glass-panel px-5 py-3 flex items-center gap-3 border-rose-200 bg-rose-50/90">
                        <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                            <svg className="w-4 h-4 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <p className="text-sm text-rose-800 font-medium">{error}</p>
                        <button
                            onClick={() => setError(null)}
                            className="ml-2 text-rose-400 hover:text-rose-600 transition-colors"
                            aria-label="Dismiss error"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && <div className="toast">{toast}</div>}

            {/* Report Modal */}
            {showReportModal && (
                <ReportModal
                    onClose={() => {
                        setShowReportModal(false);
                        setReportLocation(null);
                    }}
                    onSubmit={handleReportSubmit}
                />
            )}

            {/* Sensory Profile Modal */}
            <SensoryProfile
                triggers={sensoryTriggers}
                onTriggersChange={setSensoryTriggers}
                isOpen={showSensoryProfile}
                onClose={() => setShowSensoryProfile(false)}
            />

            {/* Calm Spot Finder Modal */}
            <CalmSpotFinder
                currentLocation={startPoint}
                onNavigate={(spot: CalmSpot) => {
                    setEndPoint({ lat: spot.lat, lng: spot.lng });
                    setShowCalmSpotFinder(false);
                    setToast(`Navigating to ${spot.name}`);
                    setTimeout(() => setToast(null), 3000);
                }}
                isOpen={showCalmSpotFinder}
                onClose={() => setShowCalmSpotFinder(false)}
            />

            {/* Saved Places Modal */}
            <SavedPlaces
                currentLocation={startPoint}
                onSelectPlace={(place) => handleSavedPlaceStart(place)}
                onSetAsStart={handleSavedPlaceStart}
                onSetAsEnd={handleSavedPlaceEnd}
                isOpen={showSavedPlaces}
                onClose={() => setShowSavedPlaces(false)}
            />

            {/* Route History Modal */}
            <RouteHistory
                onSelectRoute={handleHistoryRoute}
                isOpen={showRouteHistory}
                onClose={() => setShowRouteHistory(false)}
            />

            {/* Share Route Modal */}
            <ShareRoute
                startPoint={startPoint}
                endPoint={endPoint}
                mode={mode}
                transportMode={transportMode}
                sensitivity={sensitivity}
                isOpen={showShareRoute}
                onClose={() => setShowShareRoute(false)}
            />

            {/* Breathing Exercise Modal */}
            <BreathingExercise
                isOpen={showBreathingExercise}
                onClose={() => setShowBreathingExercise(false)}
            />

            {/* Accessibility Settings Modal */}
            <AccessibilitySettings
                isOpen={showAccessibility}
                onClose={() => setShowAccessibility(false)}
            />

            {/* Route Comparison Modal */}
            <RouteComparison
                isOpen={showRouteComparison}
                onClose={() => setShowRouteComparison(false)}
                routes={getRoutesForComparison()}
                selectedRouteId={routes?.routes?.[selectedRouteIndex]?.id || null}
                onSelectRoute={(routeId) => {
                    const index = routes?.routes?.findIndex(r => r.id === routeId);
                    if (index !== undefined && index >= 0) {
                        setSelectedRouteIndex(index);
                    }
                }}
            />

            {/* Noise Exposure Log Modal */}
            <NoiseExposureLog
                isOpen={showNoiseLog}
                onClose={() => setShowNoiseLog(false)}
            />

            {/* Top bar with weather, time awareness, and theme toggle */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-50">
                <WeatherWidget lat={DEMO_CONFIG.CENTER.lat} lng={DEMO_CONFIG.CENTER.lng} />
                <TimeAwareness />
                <button
                    onClick={() => setShowAccessibility(true)}
                    className="glass-panel p-2 hover:bg-[var(--hover-bg)] transition-colors"
                    title="Accessibility Settings"
                    aria-label="Accessibility settings"
                >
                    <span className="text-lg">♿</span>
                </button>
                <ThemeToggle />
            </div>

            {/* Quick action buttons - horizontal toolbar aligned with top bar */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-row gap-2 z-40">
                <button
                    onClick={handleUseMyLocation}
                    className="btn-fab group"
                    title="Use My Location"
                    aria-label="Use my location"
                    disabled={geolocation.loading}
                >
                    {geolocation.loading ? (
                        <span className="spinner" />
                    ) : (
                        <svg className="w-5 h-5 group-hover:scale-110 transition-transform text-[var(--color-accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    )}
                </button>
                <button
                    onClick={() => setShowSavedPlaces(true)}
                    className="btn-fab group"
                    title="Saved Places"
                    aria-label="Saved places"
                >
                    <span className="text-xl group-hover:scale-110 transition-transform">📍</span>
                </button>
                <button
                    onClick={() => setShowRouteHistory(true)}
                    className="btn-fab group"
                    title="Route History"
                    aria-label="Route history"
                >
                    <span className="text-xl group-hover:scale-110 transition-transform">🕐</span>
                </button>
                <button
                    onClick={() => setShowCalmSpotFinder(true)}
                    className="btn-fab group"
                    title="Find Calm Spot"
                    aria-label="Find calm spot"
                >
                    <span className="text-xl group-hover:scale-110 transition-transform">🧘</span>
                </button>
                <button
                    onClick={() => setShowSensoryProfile(true)}
                    className="btn-fab group"
                    title="Sensory Profile"
                    aria-label="Open sensory profile"
                >
                    <span className="text-xl group-hover:scale-110 transition-transform">🧠</span>
                </button>
                <button
                    onClick={() => setShowBreathingExercise(true)}
                    className="btn-fab group"
                    title="Breathing Exercise"
                    aria-label="Open breathing exercise"
                >
                    <span className="text-xl group-hover:scale-110 transition-transform">🌬️</span>
                </button>
                <button
                    onClick={() => setShowNoiseLog(true)}
                    className="btn-fab group"
                    title="Noise Exposure Log"
                    aria-label="Open noise exposure log"
                >
                    <span className="text-xl group-hover:scale-110 transition-transform">📊</span>
                </button>
                {routes && (
                    <>
                        <button
                            onClick={() => setShowRouteComparison(true)}
                            className="btn-fab group"
                            title="Compare Routes"
                            aria-label="Compare routes"
                        >
                            <span className="text-xl group-hover:scale-110 transition-transform">⚖️</span>
                        </button>
                        <button
                            onClick={() => setShowShareRoute(true)}
                            className="btn-fab group"
                            title="Share Route"
                            aria-label="Share route"
                        >
                            <svg className="w-5 h-5 group-hover:scale-110 transition-transform text-[var(--color-accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                            </svg>
                        </button>
                    </>
                )}
            </div>

            {/* Click mode indicator — minimal floating pill */}
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-40">
                <div className="glass-panel px-4 py-2.5 flex items-center gap-2.5">
                    <div className={`w-2 h-2 rounded-full ${clickMode === 'report' ? 'bg-amber-500' :
                        clickMode === 'start' ? 'bg-emerald-500' : 'bg-rose-500'
                        } animate-pulse`} />
                    <span className="text-sm font-medium text-[var(--color-text-primary)]">
                        {clickMode === 'report' ? 'Click to report hotspot' :
                            clickMode === 'start' ? 'Click to set origin' : 'Click to set destination'}
                    </span>
                </div>
            </div>
        </div>
    );
}