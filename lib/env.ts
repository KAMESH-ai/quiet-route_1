// Environment variable configuration and validation
// Server-side env vars (not exposed to browser)
export function getServerEnv() {
    const ORS_API_KEY = process.env.ORS_API_KEY;

    if (!ORS_API_KEY) {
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

// Demo bounding box configuration (VIT Vellore campus area)
export const DEMO_CONFIG = {
    // Bounding box: [minLng, minLat, maxLng, maxLat]
    BBOX: [79.1450, 12.9650, 79.1700, 12.9850] as [number, number, number, number],
    // Map center
    CENTER: { lat: 12.9716, lng: 79.1589 },
    // Default zoom level
    ZOOM: 16,
    // Demo area name
    AREA_NAME: 'VIT Vellore Campus',
};

// Check if coordinates are within demo bbox
export function isWithinDemoBbox(lat: number, lng: number): boolean {
    const [minLng, minLat, maxLng, maxLat] = DEMO_CONFIG.BBOX;
    return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
}
