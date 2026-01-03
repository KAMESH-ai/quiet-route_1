import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Server-side Supabase client
// Uses same anon key but accessed from server context
export function createServerSupabaseClient(): SupabaseClient | null {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey ||
        supabaseUrl === 'YOUR_SUPABASE_URL_HERE' ||
        !supabaseUrl.startsWith('http')) {
        console.warn('Supabase not configured - using demo mode without database');
        return null;
    }

    return createClient(supabaseUrl, supabaseAnonKey);
}
