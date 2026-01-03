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

// Known main road corridors for the demo area (VIT Vellore)
// These are simplified polylines representing high-traffic roads
const MAIN_ROAD_CORRIDORS: LatLng[][] = [
    // Main entrance road
    [
        { lat: 12.9690, lng: 79.1550 },
        { lat: 12.9716, lng: 79.1589 },
        { lat: 12.9740, lng: 79.1620 },
    ],
    // Ring road section
    [
        { lat: 12.9700, lng: 79.1500 },
        { lat: 12.9750, lng: 79.1550 },
        { lat: 12.9780, lng: 79.1600 },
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

// Calculate road class heuristic stress (0-2 scale)
function calculateRoadStress(point: LatLng): number {
    const distToMainRoad = distanceToMainRoads(point);

    // If within 50m of main road: high stress (2)
    // If within 100m: medium stress (1)
    // Otherwise: low stress (0)
    if (distToMainRoad < 50) return 2;
    if (distToMainRoad < 100) return 1;
    return 0;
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
    sensitivity: number
): RouteStressResult {
    // Extract and resample route points
    const points = extractCoordsFromGeoJSON(geometry);
    const sampledPoints = resamplePolyline(points, 25);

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

        // Calculate road stress
        const roadStress = calculateRoadStress(point);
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
