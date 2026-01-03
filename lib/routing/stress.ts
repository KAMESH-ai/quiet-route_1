import { LatLng, haversineDistance, resamplePolyline, extractCoordsFromGeoJSON } from './geo';
import { StressHotspot } from '../supabase/client';

export interface StressStats {
    samples_count: number;
    samples_in_hotspot_pct: number;
    top_hotspots_hit: Array<{ name: string; stress_contribution: number }>;
    road_stress_avg: number;
    hotspot_stress_avg: number;
}

export interface RouteStressResult {
    stress: number;
    cost: number;
    stats: StressStats;
}

// Known main road corridors for Tamil Nadu
// These are simplified polylines representing major highways
const MAIN_ROAD_CORRIDORS: LatLng[][] = [
    // NH44 - Chennai to Bangalore via Vellore
    [
        { lat: 13.0827, lng: 80.2707 },
        { lat: 12.9165, lng: 79.1325 }, // Vellore
        { lat: 12.8438, lng: 78.7047 }, // Krishnagiri
    ],
    // NH45 - Chennai to Trichy
    [
        { lat: 13.0827, lng: 80.2707 },
        { lat: 12.2253, lng: 79.0747 }, // Villupuram
        { lat: 10.7905, lng: 78.7047 }, // Trichy
    ],
    // NH48 - Chennai to Coimbatore via Salem
    [
        { lat: 13.0827, lng: 80.2707 },
        { lat: 11.6643, lng: 78.1460 }, // Salem
        { lat: 11.0168, lng: 76.9558 }, // Coimbatore
    ],
    // NH7 - Madurai to Kanyakumari
    [
        { lat: 9.9252, lng: 78.1198 }, // Madurai
        { lat: 8.7139, lng: 77.7567 }, // Tirunelveli
        { lat: 8.0883, lng: 77.5385 }, // Kanyakumari
    ],
    // ECR - Chennai to Puducherry
    [
        { lat: 13.0200, lng: 80.2800 },
        { lat: 12.5, lng: 80.0 },
        { lat: 11.9416, lng: 79.8083 }, // Puducherry
    ],
    // Trichy to Madurai
    [
        { lat: 10.7905, lng: 78.7047 },
        { lat: 10.3624, lng: 78.8261 }, // Dindigul
        { lat: 9.9252, lng: 78.1198 }, // Madurai
    ],
    // Inner Ring Road
    [
        { lat: 13.0827, lng: 80.2100 },
        { lat: 13.0600, lng: 80.2000 },
        { lat: 13.0400, lng: 80.2100 },
        { lat: 13.0300, lng: 80.2300 },
    ],
];

// Calculate minimum distance from point to any main road corridor
function distanceToMainRoads(point: LatLng): number {
    let minDist = Infinity;

    for (const corridor of MAIN_ROAD_CORRIDORS) {
        for (let i = 0; i < corridor.length - 1; i++) {
            const dist = pointToSegmentDistance(point, corridor[i], corridor[i + 1]);
            minDist = Math.min(minDist, dist);
        }
    }

    return minDist;
}

// Calculate distance from point to line segment
function pointToSegmentDistance(p: LatLng, a: LatLng, b: LatLng): number {
    const l2 = Math.pow(b.lat - a.lat, 2) + Math.pow(b.lng - a.lng, 2);
    if (l2 === 0) return haversineDistance(p, a);

    let t = ((p.lat - a.lat) * (b.lat - a.lat) + (p.lng - a.lng) * (b.lng - a.lng)) / l2;
    t = Math.max(0, Math.min(1, t));

    const projection: LatLng = {
        lat: a.lat + t * (b.lat - a.lat),
        lng: a.lng + t * (b.lng - a.lng),
    };

    return haversineDistance(p, projection);
}

// Time-based stress multiplier based on hour of day
function getTimeBasedStressMultiplier(hour?: number): number {
    const currentHour = hour ?? new Date().getHours();

    // Rush hours (8-10 AM, 5-8 PM) - higher traffic noise
    if ((currentHour >= 8 && currentHour <= 10) || (currentHour >= 17 && currentHour <= 20)) {
        return 1.5;
    }
    // School hours (7-9 AM, 2-4 PM) - school zone noise
    if ((currentHour >= 7 && currentHour <= 9) || (currentHour >= 14 && currentHour <= 16)) {
        return 1.3;
    }
    // Night time (10 PM - 6 AM) - quieter
    if (currentHour >= 22 || currentHour <= 6) {
        return 0.5;
    }
    // Normal daytime
    return 1.0;
}

// Calculate road class heuristic stress (0-2 scale)
function calculateRoadStress(point: LatLng, timeMultiplier: number = 1.0): number {
    const distToMainRoad = distanceToMainRoads(point);

    // Base stress based on distance to main road
    let baseStress = 0;
    if (distToMainRoad < 50) baseStress = 2;
    else if (distToMainRoad < 100) baseStress = 1;

    // Apply time multiplier
    return Math.min(2, baseStress * timeMultiplier);
}

// Calculate hotspot proximity stress (0-3 cap)
function calculateHotspotStress(
    point: LatLng,
    hotspots: StressHotspot[]
): { stress: number; contributing: Map<string, number> } {
    let totalStress = 0;
    const contributing = new Map<string, number>();

    for (const hotspot of hotspots) {
        const dist = haversineDistance(point, { lat: hotspot.lat, lng: hotspot.lng });

        if (dist <= hotspot.radius_m) {
            // stress = (severity/5) * (1 - d/radius_m) * 3
            const stress = (hotspot.severity / 5) * (1 - dist / hotspot.radius_m) * 3;
            totalStress += stress;

            const current = contributing.get(hotspot.id) || 0;
            contributing.set(hotspot.id, current + stress);
        }
    }

    // Cap at 3
    return { stress: Math.min(3, totalStress), contributing };
}

// Calculate route stress score
export function calculateRouteStress(
    geometry: GeoJSON.LineString,
    hotspots: StressHotspot[],
    distanceMeters: number,
    sensitivity: number,
    departureHour?: number
): RouteStressResult {
    // Extract and resample route points
    const points = extractCoordsFromGeoJSON(geometry);
    const sampledPoints = resamplePolyline(points, 25);

    // Get time-based multiplier
    const timeMultiplier = getTimeBasedStressMultiplier(departureHour);

    let totalStress = 0;
    let totalRoadStress = 0;
    let totalHotspotStress = 0;
    let samplesInHotspot = 0;

    // Track hotspot contributions
    const hotspotContributions = new Map<string, number>();

    for (const point of sampledPoints) {
        // Calculate hotspot stress
        const { stress: hotspotStress, contributing } = calculateHotspotStress(point, hotspots);
        totalHotspotStress += hotspotStress;

        if (hotspotStress > 0) {
            samplesInHotspot++;
            contributing.forEach((stress, id) => {
                const current = hotspotContributions.get(id) || 0;
                hotspotContributions.set(id, current + stress);
            });
        }

        // Calculate road stress with time multiplier
        const roadStress = calculateRoadStress(point, timeMultiplier);
        totalRoadStress += roadStress;

        // Combined stress capped at 5
        const combinedStress = Math.min(5, hotspotStress + roadStress);
        totalStress += combinedStress;
    }

    const samplesCount = sampledPoints.length;
    const avgStress = samplesCount > 0 ? totalStress / samplesCount : 0;

    // Get top hotspots hit
    const sortedHotspots = Array.from(hotspotContributions.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id, contribution]) => {
            const hotspot = hotspots.find(h => h.id === id);
            return {
                name: hotspot?.name || 'Unknown',
                stress_contribution: Math.round(contribution * 100) / 100,
            };
        });

    // Calculate cost
    const cost = distanceMeters * (1 + sensitivity * avgStress);

    return {
        stress: Math.round(avgStress * 100) / 100,
        cost: Math.round(cost),
        stats: {
            samples_count: samplesCount,
            samples_in_hotspot_pct: samplesCount > 0
                ? Math.round((samplesInHotspot / samplesCount) * 100)
                : 0,
            top_hotspots_hit: sortedHotspots,
            road_stress_avg: samplesCount > 0
                ? Math.round((totalRoadStress / samplesCount) * 100) / 100
                : 0,
            hotspot_stress_avg: samplesCount > 0
                ? Math.round((totalHotspotStress / samplesCount) * 100) / 100
                : 0,
        },
    };
}
