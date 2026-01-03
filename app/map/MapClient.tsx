'use client';

import { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Circle, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { DEMO_CONFIG } from '@/lib/env';
import ControlPanel from './components/ControlPanel';
import ResultsPanel from './components/ResultsPanel';
import ReportModal from './components/ReportModal';
import Legend from './components/Legend';

// Fix Leaflet marker icon issue
const createIcon = (color: string) => {
    return L.divIcon({
        className: 'custom-marker',
        html: `<div style="
      background-color: ${color};
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    "></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
    });
};

const startIcon = createIcon('#10B981');
const endIcon = createIcon('#EF4444');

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

// Category colors for hotspots
const categoryColors: Record<string, string> = {
    noise: '#F59E0B',
    construction: '#EF4444',
    crime: '#8B5CF6',
    lighting: '#6B7280',
    other: '#3B82F6',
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
    const [sensitivity, setSensitivity] = useState(0.6);
    const [hotspots, setHotspots] = useState<Hotspot[]>([]);
    const [routes, setRoutes] = useState<RouteResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showReportModal, setShowReportModal] = useState(false);
    const [reportLocation, setReportLocation] = useState<LatLng | null>(null);
    const [toast, setToast] = useState<string | null>(null);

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

        try {
            const response = await fetch('/api/route', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    start: startPoint,
                    end: endPoint,
                    mode,
                    sensitivity,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || data.error || 'Failed to compute route');
            }

            setRoutes(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
        } finally {
            setLoading(false);
        }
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

                {/* Demo area boundary */}
                <Circle
                    center={[DEMO_CONFIG.CENTER.lat, DEMO_CONFIG.CENTER.lng]}
                    radius={1000}
                    pathOptions={{
                        color: '#3B82F6',
                        fillColor: '#3B82F6',
                        fillOpacity: 0.05,
                        weight: 2,
                        dashArray: '5, 10',
                    }}
                />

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

                {/* Fast route (gray dashed) */}
                {routes?.fast && (
                    <Polyline
                        positions={getRouteCoords(routes.fast.geojson)}
                        pathOptions={{
                            color: '#6B7280',
                            weight: 4,
                            dashArray: '10, 10',
                            opacity: 0.7,
                        }}
                    />
                )}

                {/* Quiet route (solid blue) */}
                {routes?.quiet && (
                    <Polyline
                        positions={getRouteCoords(routes.quiet.geojson)}
                        pathOptions={{
                            color: '#3B82F6',
                            weight: 5,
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
                sensitivity={sensitivity}
                clickMode={clickMode}
                loading={loading}
                onModeChange={setMode}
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
                    onClose={() => setRoutes(null)}
                />
            )}

            {/* Legend */}
            <Legend />

            {/* Error display */}
            {error && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
                    {error}
                    <button
                        onClick={() => setError(null)}
                        className="ml-2 text-white hover:text-red-200"
                    >
                        ✕
                    </button>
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

            {/* Click mode indicator */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white px-4 py-2 rounded-lg shadow-md z-40">
                {clickMode === 'report' ? (
                    <span className="text-purple-600 font-medium">📍 Click map to report a hotspot</span>
                ) : clickMode === 'start' ? (
                    <span className="text-green-600 font-medium">📍 Click map to set start point</span>
                ) : (
                    <span className="text-red-600 font-medium">📍 Click map to set end point</span>
                )}
            </div>
        </div>
    );
}
