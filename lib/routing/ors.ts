import { getServerEnv } from '../env';
import { LatLng, hotspotsToAvoidPolygons } from './geo';
import { StressHotspot } from '../supabase/client';

const ORS_DIRECTIONS_URL = 'https://api.openrouteservice.org/v2/directions/foot-walking/geojson';

export interface ORSRouteResponse {
    type: 'FeatureCollection';
    features: Array<{
        type: 'Feature';
        geometry: GeoJSON.LineString;
        properties: {
            summary: {
                distance: number; // meters
                duration: number; // seconds
            };
            segments: Array<{
                distance: number;
                duration: number;
                steps: Array<{
                    distance: number;
                    duration: number;
                    type: number;
                    instruction: string;
                    name: string;
                    way_points: [number, number];
                }>;
            }>;
        };
    }>;
}

export interface RouteResult {
    geojson: GeoJSON.LineString;
    distance_m: number;
    duration_s: number;
}

// Fetch route from ORS
export async function fetchORSRoute(
    start: LatLng,
    end: LatLng,
    avoidPolygons?: GeoJSON.FeatureCollection
): Promise<RouteResult | null> {
    const { ORS_API_KEY } = getServerEnv();

    const body: Record<string, unknown> = {
        coordinates: [
            [start.lng, start.lat],
            [end.lng, end.lat],
        ],
        preference: 'recommended',
        units: 'm',
        geometry: true,
    };

    // Add avoid polygons if provided
    if (avoidPolygons && avoidPolygons.features.length > 0) {
        body.options = {
            avoid_polygons: avoidPolygons,
        };
    }

    try {
        const response = await fetch(ORS_DIRECTIONS_URL, {
            method: 'POST',
            headers: {
                'Authorization': ORS_API_KEY,
                'Content-Type': 'application/json',
                'Accept': 'application/json, application/geo+json',
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('ORS API error:', response.status, errorText);

            if (response.status === 403) {
                throw new Error('ORS API key invalid or quota exceeded');
            }
            if (response.status === 404) {
                // Route not found (possibly due to avoid polygons blocking all paths)
                return null;
            }

            throw new Error(`ORS API error: ${response.status}`);
        }

        const data: ORSRouteResponse = await response.json();

        if (!data.features || data.features.length === 0) {
            return null;
        }

        const feature = data.features[0];

        return {
            geojson: feature.geometry,
            distance_m: feature.properties.summary.distance,
            duration_s: feature.properties.summary.duration,
        };
    } catch (error) {
        console.error('Error fetching ORS route:', error);
        throw error;
    }
}

// Generate multiple route candidates using avoid polygons
export async function generateRouteCandidates(
    start: LatLng,
    end: LatLng,
    hotspots: StressHotspot[]
): Promise<Array<{ route: RouteResult; avoidLevel: string }>> {
    const candidates: Array<{ route: RouteResult; avoidLevel: string }> = [];

    // 1. Base route (no avoidance)
    try {
        const baseRoute = await fetchORSRoute(start, end);
        if (baseRoute) {
            candidates.push({ route: baseRoute, avoidLevel: 'none' });
        }
    } catch (error) {
        console.error('Failed to get base route:', error);
        throw error;
    }

    // 2. Avoid severity >= 4 hotspots
    const avoidSeverity4 = hotspotsToAvoidPolygons(hotspots, 4);
    if (avoidSeverity4.features.length > 0) {
        try {
            const route4 = await fetchORSRoute(start, end, avoidSeverity4);
            if (route4) {
                candidates.push({ route: route4, avoidLevel: 'severity>=4' });
            }
        } catch (error) {
            console.error('Failed to get route avoiding severity 4+:', error);
        }
    }

    // 3. Avoid severity >= 3 hotspots
    const avoidSeverity3 = hotspotsToAvoidPolygons(hotspots, 3);
    if (avoidSeverity3.features.length > 0) {
        try {
            const route3 = await fetchORSRoute(start, end, avoidSeverity3);
            if (route3) {
                candidates.push({ route: route3, avoidLevel: 'severity>=3' });
            }
        } catch (error) {
            console.error('Failed to get route avoiding severity 3+:', error);
        }
    }

    return candidates;
}
