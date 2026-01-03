// Geometry utilities for route processing

export interface LatLng {
    lat: number;
    lng: number;
}

export interface BBox {
    minLng: number;
    minLat: number;
    maxLng: number;
    maxLat: number;
}

// Calculate distance between two points using Haversine formula
export function haversineDistance(p1: LatLng, p2: LatLng): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = toRad(p2.lat - p1.lat);
    const dLng = toRad(p2.lng - p1.lng);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(p1.lat)) * Math.cos(toRad(p2.lat)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function toRad(deg: number): number {
    return deg * (Math.PI / 180);
}

// Decode polyline from ORS format (standard Google polyline encoding)
export function decodePolyline(encoded: string, precision: number = 5): LatLng[] {
    const points: LatLng[] = [];
    let index = 0;
    let lat = 0;
    let lng = 0;
    const factor = Math.pow(10, precision);

    while (index < encoded.length) {
        let result = 0;
        let shift = 0;
        let byte: number;

        do {
            byte = encoded.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
        } while (byte >= 0x20);

        const dlat = result & 1 ? ~(result >> 1) : result >> 1;
        lat += dlat;

        result = 0;
        shift = 0;

        do {
            byte = encoded.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
        } while (byte >= 0x20);

        const dlng = result & 1 ? ~(result >> 1) : result >> 1;
        lng += dlng;

        points.push({ lat: lat / factor, lng: lng / factor });
    }

    return points;
}

// Extract coordinates from GeoJSON LineString
export function extractCoordsFromGeoJSON(geojson: GeoJSON.LineString): LatLng[] {
    return geojson.coordinates.map(([lng, lat]) => ({ lat, lng }));
}

// Resample polyline to have points approximately every N meters
export function resamplePolyline(points: LatLng[], intervalMeters: number = 25): LatLng[] {
    if (points.length < 2) return points;

    const resampled: LatLng[] = [points[0]];
    let accumulatedDistance = 0;

    for (let i = 1; i < points.length; i++) {
        const segmentDist = haversineDistance(points[i - 1], points[i]);
        accumulatedDistance += segmentDist;

        while (accumulatedDistance >= intervalMeters) {
            // Interpolate point
            const overshoot = accumulatedDistance - intervalMeters;
            const ratio = (segmentDist - overshoot) / segmentDist;

            const interpolated: LatLng = {
                lat: points[i - 1].lat + ratio * (points[i].lat - points[i - 1].lat),
                lng: points[i - 1].lng + ratio * (points[i].lng - points[i - 1].lng),
            };
            resampled.push(interpolated);
            accumulatedDistance -= intervalMeters;
        }
    }

    // Always include last point
    if (points.length > 0) {
        resampled.push(points[points.length - 1]);
    }

    return resampled;
}

// Create bounding box from start/end with buffer
export function createCorridorBBox(start: LatLng, end: LatLng, bufferDegrees: number = 0.01): BBox {
    return {
        minLng: Math.min(start.lng, end.lng) - bufferDegrees,
        minLat: Math.min(start.lat, end.lat) - bufferDegrees,
        maxLng: Math.max(start.lng, end.lng) + bufferDegrees,
        maxLat: Math.max(start.lat, end.lat) + bufferDegrees,
    };
}

// Convert circle to polygon (for avoid_polygons in ORS)
export function circleToPolygon(center: LatLng, radiusMeters: number, numPoints: number = 16): number[][] {
    const coords: number[][] = [];
    const degPerMeterLat = 1 / 111320;
    const degPerMeterLng = 1 / (111320 * Math.cos(toRad(center.lat)));

    for (let i = 0; i <= numPoints; i++) {
        const angle = (2 * Math.PI * i) / numPoints;
        const dx = radiusMeters * Math.cos(angle) * degPerMeterLng;
        const dy = radiusMeters * Math.sin(angle) * degPerMeterLat;
        coords.push([center.lng + dx, center.lat + dy]);
    }

    return coords;
}

// Convert hotspots to GeoJSON FeatureCollection for avoid_polygons
export function hotspotsToAvoidPolygons(
    hotspots: Array<{ lat: number; lng: number; radius_m: number; severity: number }>,
    minSeverity: number = 4
): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = hotspots
        .filter(h => h.severity >= minSeverity)
        .map(h => ({
            type: 'Feature' as const,
            properties: {},
            geometry: {
                type: 'Polygon' as const,
                coordinates: [circleToPolygon({ lat: h.lat, lng: h.lng }, h.radius_m)],
            },
        }));

    return {
        type: 'FeatureCollection',
        features,
    };
}
