import { getServerEnv } from '../env';
import { LatLng, hotspotsToAvoidPolygons } from './geo';
import { StressHotspot } from '../supabase/client';

// ORS profile names for different transport modes
export type TransportMode = 'car' | 'bike' | 'walking';

const ORS_PROFILES: Record<TransportMode, string> = {
    car: 'driving-car',
    bike: 'cycling-regular',
    walking: 'foot-walking',
};

const getORSDirectionsUrl = (mode: TransportMode) =>
    `https://api.openrouteservice.org/v2/directions/${ORS_PROFILES[mode]}/geojson`;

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
    avoidPolygons?: GeoJSON.FeatureCollection,
    preference: 'fastest' | 'shortest' | 'recommended' = 'recommended',
    transportMode: TransportMode = 'car'
): Promise<RouteResult | null> {
    const { ORS_API_KEY } = getServerEnv();

    if (!ORS_API_KEY) {
        throw new Error('ORS API key not configured. Please add ORS_API_KEY to environment variables.');
    }

    const url = getORSDirectionsUrl(transportMode);

    const body: Record<string, unknown> = {
        coordinates: [
            [start.lng, start.lat],
            [end.lng, end.lat],
        ],
        preference,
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
        const response = await fetch(url, {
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

            if (response.status === 401 || response.status === 403) {
                throw new Error('ORS API key invalid or quota exceeded. Please check your API key configuration.');
            }
            if (response.status === 404) {
                // Parse the error to check if it's a "no routable point" error
                try {
                    const errorJson = JSON.parse(errorText);
                    if (errorJson.error?.code === 2010) {
                        throw new Error('NO_ROUTABLE_POINT: The selected point is not near a road. Please click closer to a street or road.');
                    }
                } catch (parseError) {
                    // If parsing fails, continue with default behavior
                }
                // Route not found (possibly due to avoid polygons blocking all paths)
                return null;
            }
            if (response.status === 429) {
                throw new Error('ORS API quota exceeded. Please try again later.');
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

// Generate multiple route candidates using avoid polygons and different preferences
export async function generateRouteCandidates(
    start: LatLng,
    end: LatLng,
    hotspots: StressHotspot[],
    transportMode: TransportMode = 'car'
): Promise<Array<{ route: RouteResult; avoidLevel: string }>> {
    const candidates: Array<{ route: RouteResult; avoidLevel: string }> = [];

    // 1. Fastest route (shortest time, typically main roads)
    try {
        const fastestRoute = await fetchORSRoute(start, end, undefined, 'fastest', transportMode);
        if (fastestRoute) {
            candidates.push({ route: fastestRoute, avoidLevel: 'fastest' });
        }
    } catch (error) {
        console.error('Failed to get fastest route:', error);
    }

    // 2. Shortest route (shortest distance, may use smaller roads)
    try {
        const shortestRoute = await fetchORSRoute(start, end, undefined, 'shortest', transportMode);
        if (shortestRoute) {
            candidates.push({ route: shortestRoute, avoidLevel: 'shortest' });
        }
    } catch (error) {
        console.error('Failed to get shortest route:', error);
    }

    // 3. Recommended route (balanced)
    try {
        const recommendedRoute = await fetchORSRoute(start, end, undefined, 'recommended', transportMode);
        if (recommendedRoute) {
            candidates.push({ route: recommendedRoute, avoidLevel: 'recommended' });
        }
    } catch (error) {
        console.error('Failed to get recommended route:', error);
    }

    // 4. Avoid severity >= 4 hotspots (if any exist)
    const avoidSeverity4 = hotspotsToAvoidPolygons(hotspots, 4);
    if (avoidSeverity4.features.length > 0) {
        try {
            const route4 = await fetchORSRoute(start, end, avoidSeverity4, 'recommended', transportMode);
            if (route4) {
                candidates.push({ route: route4, avoidLevel: 'severity>=4' });
            }
        } catch (error) {
            console.error('Failed to get route avoiding severity 4+:', error);
        }
    }

    // 5. Avoid severity >= 3 hotspots (if any exist)
    const avoidSeverity3 = hotspotsToAvoidPolygons(hotspots, 3);
    if (avoidSeverity3.features.length > 0) {
        try {
            const route3 = await fetchORSRoute(start, end, avoidSeverity3, 'recommended', transportMode);
            if (route3) {
                candidates.push({ route: route3, avoidLevel: 'severity>=3' });
            }
        } catch (error) {
            console.error('Failed to get route avoiding severity 3+:', error);
        }
    }

    // If no candidates were generated, throw error
    if (candidates.length === 0) {
        throw new Error('No routes could be generated');
    }

    return candidates;
}
