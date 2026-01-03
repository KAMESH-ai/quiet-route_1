import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const bbox = searchParams.get('bbox');

        const supabase = createServerSupabaseClient();

        // If Supabase is not configured, return empty array
        if (!supabase) {
            return NextResponse.json({
                hotspots: [],
                message: 'Supabase not configured - no hotspots available'
            });
        }

        let query = supabase.from('stress_hotspots').select('*');

        // If bbox provided, filter by it
        if (bbox) {
            const [minLng, minLat, maxLng, maxLat] = bbox.split(',').map(Number);

            if (!isNaN(minLng) && !isNaN(minLat) && !isNaN(maxLng) && !isNaN(maxLat)) {
                query = query
                    .gte('lat', minLat)
                    .lte('lat', maxLat)
                    .gte('lng', minLng)
                    .lte('lng', maxLng);
            }
        }

        const { data: hotspots, error } = await query;

        if (error) {
            console.error('Error fetching hotspots:', error);
            return NextResponse.json(
                { error: 'Failed to fetch hotspots' },
                { status: 500 }
            );
        }

        // Also fetch user reports
        let reportQuery = supabase.from('user_reports').select('*');

        if (bbox) {
            const [minLng, minLat, maxLng, maxLat] = bbox.split(',').map(Number);

            if (!isNaN(minLng) && !isNaN(minLat) && !isNaN(maxLng) && !isNaN(maxLat)) {
                reportQuery = reportQuery
                    .gte('lat', minLat)
                    .lte('lat', maxLat)
                    .gte('lng', minLng)
                    .lte('lng', maxLng);
            }
        }

        const { data: reports } = await reportQuery;

        // Convert reports to hotspot format
        const reportHotspots = (reports || []).map(report => ({
            id: report.id,
            name: `User Report: ${report.category}`,
            category: report.category,
            severity: report.severity,
            lat: report.lat,
            lng: report.lng,
            radius_m: 50,
            source: 'user',
            created_at: report.created_at,
        }));

        return NextResponse.json({
            hotspots: [...(hotspots || []), ...reportHotspots],
        });

    } catch (error) {
        console.error('Hotspots API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
