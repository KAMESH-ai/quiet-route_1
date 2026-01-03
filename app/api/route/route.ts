/**
 * Route Computation API
 * 
 * SECURITY FEATURES:
 * - Rate limiting (20 requests/minute per IP)
 * - Strict input validation with schema enforcement
 * - Coordinate bounds checking
 * - No API keys exposed to client
 * 
 * @see /lib/security for security utilities
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { generateRouteCandidates, TransportMode } from '@/lib/routing/ors';
import { calculateRouteStress, RouteStressResult } from '@/lib/routing/stress';
import { createCorridorBBox } from '@/lib/routing/geo';
import { isWithinDemoBbox, DEMO_CONFIG } from '@/lib/env';
import { StressHotspot } from '@/lib/supabase/client';

// Security imports
import {
    withRateLimit,
    RATE_LIMITS,
    validateRouteRequest,
    createValidationErrorResponse,
    getClientIP
} from '@/lib/security';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface RouteOutput {
    id: string;
    name: string;
    geojson: GeoJSON.LineString;
    distance_m: number;
    duration_s: number;
    stress: number;
    cost: number;
    stats: RouteStressResult['stats'];
    isQuietest: boolean;
    isFastest: boolean;
}

interface RouteResponse {
    routes: RouteOutput[];
    selectedIndex: number;
    message?: string;
}

// ============================================================================
// API HANDLER
// ============================================================================

export async function POST(request: NextRequest) {
    // -------------------------------------------------------------------------
    // SECURITY: Rate limiting check
    // -------------------------------------------------------------------------
    const rateLimitResponse = withRateLimit(request, RATE_LIMITS.ROUTE);
    if (rateLimitResponse) {
        return rateLimitResponse;
    }

    try {
        // ---------------------------------------------------------------------
        // SECURITY: Parse and validate request body
        // ---------------------------------------------------------------------
        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: 'Invalid JSON', message: 'Request body must be valid JSON' },
                { status: 400 }
            );
        }

        // Strict schema validation
        const validation = validateRouteRequest(body);
        if (!validation.success) {
            console.warn(
                `[VALIDATION] Route request rejected from ${getClientIP(request)}:`,
                validation.errors
            );
            return createValidationErrorResponse(validation.errors!);
        }

        const { start, end, mode, sensitivity, transportMode } = validation.data!;

        // ---------------------------------------------------------------------
        // SECURITY: Geographic bounds check (prevent misuse)
        // ---------------------------------------------------------------------
        if (!isWithinDemoBbox(start.lat, start.lng) || !isWithinDemoBbox(end.lat, end.lng)) {
            return NextResponse.json(
                {
                    error: 'Location outside service area',
                    message: `Start and end points must be within ${DEMO_CONFIG.AREA_NAME}. Please select points within the service region.`
                },
                { status: 400 }
            );
        }

        // ---------------------------------------------------------------------
        // BUSINESS LOGIC: Fetch hotspots
        // ---------------------------------------------------------------------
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
            candidates = await generateRouteCandidates(
                start,
                end,
                allHotspots,
                transportMode as TransportMode
            );
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';

            // Log for debugging (no sensitive data)
            console.error(`[ROUTE] Generation failed: ${errorMessage}`);

            if (errorMessage.includes('quota exceeded') || errorMessage.includes('invalid')) {
                return NextResponse.json(
                    {
                        error: 'Service temporarily unavailable',
                        message: 'The routing service is currently unavailable. Please try again later.'
                    },
                    { status: 503 }
                );
            }

            if (errorMessage.includes('NO_ROUTABLE_POINT')) {
                return NextResponse.json(
                    {
                        error: 'Location not on road',
                        message: 'The selected point is not near a road. Please click closer to a street or highway.'
                    },
                    { status: 400 }
                );
            }

            return NextResponse.json(
                {
                    error: 'Route computation failed',
                    message: 'Unable to compute route. Please try different locations.'
                },
                { status: 500 }
            );
        }

        if (candidates.length === 0) {
            return NextResponse.json(
                {
                    error: 'No route found',
                    message: 'No route could be found between the selected points.'
                },
                { status: 404 }
            );
        }

        // Score all candidates
        const scoredCandidates = candidates.map(({ route, avoidLevel }, index) => {
            const stressResult = calculateRouteStress(
                route.geojson,
                allHotspots,
                route.distance_m,
                sensitivity
            );

            return {
                id: `route-${index}`,
                route,
                avoidLevel,
                stress: stressResult.stress,
                cost: stressResult.cost,
                stats: stressResult.stats,
            };
        });

        // Find fastest (lowest duration) and quietest (lowest stress/cost)
        const fastestIndex = scoredCandidates.reduce((minIdx, curr, idx, arr) =>
            curr.route.duration_s < arr[minIdx].route.duration_s ? idx : minIdx, 0
        );

        const quietestIndex = scoredCandidates.reduce((minIdx, curr, idx, arr) =>
            curr.cost < arr[minIdx].cost ? idx : minIdx, 0
        );

        // Sort by stress (quietest first), then by duration
        const sortedCandidates = [...scoredCandidates].sort((a, b) => {
            // Primary sort by stress
            if (a.stress !== b.stress) return a.stress - b.stress;
            // Secondary sort by duration
            return a.route.duration_s - b.route.duration_s;
        });

        // Remove duplicates (routes with same distance and duration)
        const uniqueRoutes: typeof sortedCandidates = [];
        const seen = new Set<string>();
        for (const candidate of sortedCandidates) {
            const key = `${Math.round(candidate.route.distance_m)}-${Math.round(candidate.route.duration_s)}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueRoutes.push(candidate);
            }
        }

        // Generate route names
        const getRouteName = (candidate: typeof uniqueRoutes[0], idx: number): string => {
            const isQuietest = candidate === uniqueRoutes.find(r =>
                scoredCandidates[quietestIndex].id === scoredCandidates.find(s => s.route === candidate.route)?.id
            );
            const isFastest = candidate === uniqueRoutes.find(r =>
                scoredCandidates[fastestIndex].id === scoredCandidates.find(s => s.route === candidate.route)?.id
            );

            if (candidate.cost === scoredCandidates[quietestIndex].cost) return '🧘 Quietest Route';
            if (candidate.route.duration_s === scoredCandidates[fastestIndex].route.duration_s) return '🚀 Fastest Route';
            if (candidate.avoidLevel === 'shortest') return '📍 Shortest Route';
            return `🛤️ Route Option ${idx + 1}`;
        };

        const routes: RouteOutput[] = uniqueRoutes.map((candidate, idx) => ({
            id: `route-${idx}`,
            name: getRouteName(candidate, idx),
            geojson: candidate.route.geojson,
            distance_m: Math.round(candidate.route.distance_m),
            duration_s: Math.round(candidate.route.duration_s),
            stress: candidate.stress,
            cost: candidate.cost,
            stats: candidate.stats,
            isQuietest: candidate.cost === scoredCandidates[quietestIndex].cost,
            isFastest: candidate.route.duration_s === scoredCandidates[fastestIndex].route.duration_s,
        }));

        const response: RouteResponse = {
            routes,
            selectedIndex: 0, // Quietest is always first after sorting
        };

        return NextResponse.json(response);

    } catch (error) {
        console.error('Route API error:', error);

        // Provide user-friendly error messages
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        if (errorMessage.includes('NO_ROUTABLE_POINT')) {
            return NextResponse.json(
                {
                    error: 'Location not accessible',
                    message: 'The selected point is not near a road. Please click closer to a street or road on the map.'
                },
                { status: 400 }
            );
        }

        if (errorMessage.includes('ORS API key')) {
            return NextResponse.json(
                {
                    error: 'Service configuration error',
                    message: 'The routing service is not properly configured. Please contact the administrator.'
                },
                { status: 503 }
            );
        }

        if (errorMessage.includes('quota exceeded')) {
            return NextResponse.json(
                {
                    error: 'Service limit reached',
                    message: 'The routing service has reached its daily limit. Please try again tomorrow.'
                },
                { status: 429 }
            );
        }

        return NextResponse.json(
            {
                error: 'Failed to compute route',
                message: 'An unexpected error occurred. Please try again or select different locations.'
            },
            { status: 500 }
        );
    }
}
