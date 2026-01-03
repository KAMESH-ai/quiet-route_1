import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getClientEnv } from '../env';

// Client-side Supabase client (uses anon key, respects RLS)
const { SUPABASE_URL, SUPABASE_ANON_KEY } = getClientEnv();

// Only create client if valid URL is provided
const isValidUrl = SUPABASE_URL && SUPABASE_URL.startsWith('http') && !SUPABASE_URL.includes('YOUR_');

export const supabase: SupabaseClient | null = isValidUrl
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

// Types for database tables
export interface StressHotspot {
    id: string;
    name: string;
    category: 'noise' | 'construction' | 'crime' | 'lighting' | 'other';
    severity: number; // 1-5
    lat: number;
    lng: number;
    radius_m: number;
    source: string;
    created_at: string;
}

export interface UserReport {
    id?: string;
    category: 'noise' | 'construction' | 'crime' | 'lighting' | 'other';
    severity: number; // 1-5
    note?: string;
    lat: number;
    lng: number;
    created_at?: string;
}
