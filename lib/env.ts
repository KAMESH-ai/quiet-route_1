// Environment variable configuration and validation
// Server-side env vars (not exposed to browser)
export function getServerEnv() {
    const ORS_API_KEY = process.env.ORS_API_KEY;

    if (!ORS_API_KEY) {
        // During build time, return empty to allow build to complete
        // Runtime will fail gracefully with proper error message
        if (process.env.NODE_ENV === 'production' && typeof window === 'undefined') {
            console.warn('ORS_API_KEY not set - routing will not work');
            return { ORS_API_KEY: '' };
        }
        throw new Error(
            'Missing ORS_API_KEY environment variable. ' +
            'Add it to .env.local for local development or Vercel dashboard for production.'
        );
    }

    return {
        ORS_API_KEY,
    };
}

// Client-side env vars (safe to expose)
export function getClientEnv() {
    const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        console.warn(
            'Missing Supabase environment variables. ' +
            'Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local'
        );
    }

    return {
        SUPABASE_URL: SUPABASE_URL || '',
        SUPABASE_ANON_KEY: SUPABASE_ANON_KEY || '',
    };
}

// Demo bounding box configuration (Tamil Nadu & Puducherry)
export const DEMO_CONFIG = {
    // Bounding box: [minLng, minLat, maxLng, maxLat]
    BBOX: [76.0, 8.0, 80.5, 13.6] as [number, number, number, number],
    // Map center (Tamil Nadu center)
    CENTER: { lat: 10.8, lng: 78.7 },
    // Default zoom level
    ZOOM: 7,
    // Demo area name
    AREA_NAME: 'Tamil Nadu & Puducherry',
};

// Check if coordinates are within demo bbox
export function isWithinDemoBbox(lat: number, lng: number): boolean {
    const [minLng, minLat, maxLng, maxLat] = DEMO_CONFIG.BBOX;
    return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
}
