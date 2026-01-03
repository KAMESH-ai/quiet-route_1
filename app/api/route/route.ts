import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { generateRouteCandidates } from '@/lib/routing/ors';
import { calculateRouteStress, RouteStressResult } from '@/lib/routing/stress';
import { createCorridorBBox } from '@/lib/routing/geo';
import { isWithinDemoBbox } from '@/lib/env';
import { StressHotspot } from '@/lib/supabase/client';

interface RouteInput {
    start: { lat: number; lng: number };
    end: { lat: number; lng: number };
    mode: 'fastest' | 'quietest';
    sensitivity: number;
}

interface RouteOutput {
    geojson: GeoJSON.LineString;
    distance_m: number;
    duration_s: number;
    stress: number;
    cost: number;
    stats: RouteStressResult['stats'];
}

interface RouteResponse {
    fast: RouteOutput | null;
    quiet: RouteOutput | null;
    chosen: 'fast' | 'quiet';
    message?: string;
}

export async function POST(request: NextRequest) {
    try {
        const body: RouteInput = await request.json();
        const { start, end, mode, sensitivity } = body;

        // Validate inputs
        if (!start || !end || typeof start.lat !== 'number' || typeof start.lng !== 'number') {
            return NextResponse.json(
                { error: 'Invalid start or end coordinates' },
                { status: 400 }
            );
        }

        // Check if within demo bbox
        if (!isWithinDemoBbox(start.lat, start.lng) || !isWithinDemoBbox(end.lat, end.lng)) {
            return NextResponse.json(
                {
                    error: 'Location outside demo area',
                    message: 'Start and end points must be within Tamil Nadu & Puducherry. Please select points within the region.'
                },
                { status: 400 }
            );
        }

        const effectiveSensitivity = typeof sensitivity === 'number' ? sensitivity : 0.6;

        // Fetch hotspots from Supabase within corridor
        const supabase = createServerSupabaseClient();
        const bbox = createCorridorBBox(start, end, 0.01);

        let allHotspots: StressHotspot[] = [];

        // Only query Supabase if it's configured
        if (supabase) {
            const { data: hotspots, error: hotspotError } = await supabase
                .from('stress_hotspots')
                .select('*')
                .gte('lat', bbox.minLat)
                .lte('lat', bbox.maxLat)
                .gte('lng', bbox.minLng)
                .lte('lng', bbox.maxLng);

            if (hotspotError) {
                console.error('Error fetching hotspots:', hotspotError);
            }

            allHotspots = hotspots || [];

            // Also fetch user reports and treat them as hotspots
            const { data: reports } = await supabase
                .from('user_reports')
                .select('*')
                .gte('lat', bbox.minLat)
                .lte('lat', bbox.maxLat)
                .gte('lng', bbox.minLng)
                .lte('lng', bbox.maxLng);

            if (reports) {
                for (const report of reports) {
                    allHotspots.push({
                        id: report.id,
                        name: `User Report: ${report.category}`,
                        category: report.category,
                        severity: report.severity,
                        lat: report.lat,
                        lng: report.lng,
                        radius_m: 50, // Default radius for user reports
                        source: 'user',
                        created_at: report.created_at,
                    });
                }
            }
        }

        // Generate route candidates
        let candidates;
        try {
            candidates = await generateRouteCandidates(start, end, allHotspots);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            if (errorMessage.includes('quota exceeded') || errorMessage.includes('invalid')) {
                return NextResponse.json(
                    { error: 'ORS API quota exceeded or invalid key' },
                    { status: 503 }
                );
            }

            return NextResponse.json(
                { error: 'Failed to compute route', details: errorMessage },
                { status: 500 }
            );
        }

        if (candidates.length === 0) {
            return NextResponse.json(
                { error: 'No route found between the selected points' },
                { status: 404 }
            );
        }

        // Score all candidates
        const scoredCandidates = candidates.map(({ route, avoidLevel }) => {
            const stressResult = calculateRouteStress(
                route.geojson,
                allHotspots,
                route.distance_m,
                effectiveSensitivity
            );

            return {
                route,
                avoidLevel,
                stress: stressResult.stress,
                cost: stressResult.cost,
                stats: stressResult.stats,
            };
        });

        // Find fastest (lowest distance) and quietest (lowest cost)
        const fastestCandidate = scoredCandidates.reduce((a, b) =>
            a.route.distance_m < b.route.distance_m ? a : b
        );

        const quietestCandidate = scoredCandidates.reduce((a, b) =>
            a.cost < b.cost ? a : b
        );

        const response: RouteResponse = {
            fast: {
                geojson: fastestCandidate.route.geojson,
                distance_m: Math.round(fastestCandidate.route.distance_m),
                duration_s: Math.round(fastestCandidate.route.duration_s),
                stress: fastestCandidate.stress,
                cost: fastestCandidate.cost,
                stats: fastestCandidate.stats,
            },
            quiet: {
                geojson: quietestCandidate.route.geojson,
                distance_m: Math.round(quietestCandidate.route.distance_m),
                duration_s: Math.round(quietestCandidate.route.duration_s),
                stress: quietestCandidate.stress,
                cost: quietestCandidate.cost,
                stats: quietestCandidate.stats,
            },
            chosen: mode === 'quietest' ? 'quiet' : 'fast',
        };

        return NextResponse.json(response);

    } catch (error) {
        console.error('Route API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
