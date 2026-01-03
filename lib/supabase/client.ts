import { createClient } from '@supabase/supabase-js';
import { getClientEnv } from '../env';

// Client-side Supabase client (uses anon key, respects RLS)
const { SUPABASE_URL, SUPABASE_ANON_KEY } = getClientEnv();

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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
