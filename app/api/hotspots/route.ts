/**
 * Hotspots API
 * 
 * SECURITY FEATURES:
 * - Rate limiting (60 requests/minute per IP)
 * - Strict bbox validation with bounds checking
 * - No sensitive data exposed
 * 
 * @see /lib/security for security utilities
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
    withRateLimit,
    RATE_LIMITS,
    validateBBox,
    getClientIP
} from '@/lib/security';

export async function GET(request: NextRequest) {
    // -------------------------------------------------------------------------
    // SECURITY: Rate limiting check
    // -------------------------------------------------------------------------
    const rateLimitResponse = withRateLimit(request, RATE_LIMITS.HOTSPOTS);
    if (rateLimitResponse) {
        return rateLimitResponse;
    }

    try {
        const { searchParams } = new URL(request.url);
        const bboxParam = searchParams.get('bbox');

        // ---------------------------------------------------------------------
        // SECURITY: Validate bbox parameter if provided
        // ---------------------------------------------------------------------
        let validatedBbox: { minLng: number; minLat: number; maxLng: number; maxLat: number } | null = null;

        if (bboxParam) {
            const bboxValidation = validateBBox(bboxParam);
            if (!bboxValidation.success) {
                console.warn(
                    `[VALIDATION] Hotspots bbox rejected from ${getClientIP(request)}:`,
                    bboxValidation.errors
                );
                return NextResponse.json(
                    {
                        error: 'Invalid bbox parameter',
                        message: 'Bounding box must be in format: minLng,minLat,maxLng,maxLat with valid coordinates'
                    },
                    { status: 400 }
                );
            }
            validatedBbox = bboxValidation.data!;
        }

        const supabase = createServerSupabaseClient();

        // If Supabase is not configured, return empty array
        if (!supabase) {
            return NextResponse.json({
                hotspots: [],
                message: 'Database not configured - no hotspots available'
            });
        }

        let query = supabase.from('stress_hotspots').select('*');

        // Apply validated bbox filter
        if (validatedBbox) {
            query = query
                .gte('lat', validatedBbox.minLat)
                .lte('lat', validatedBbox.maxLat)
                .gte('lng', validatedBbox.minLng)
                .lte('lng', validatedBbox.maxLng);
        }

        const { data: hotspots, error } = await query;

        if (error) {
            console.error('[HOTSPOTS] Database query error:', error.message);
            return NextResponse.json(
                {
                    error: 'Service unavailable',
                    message: 'Unable to fetch hotspot data. Please try again later.'
                },
                { status: 503 }
            );
        }

        // Also fetch user reports
        let reportQuery = supabase.from('user_reports').select('*');

        if (validatedBbox) {
            reportQuery = reportQuery
                .gte('lat', validatedBbox.minLat)
                .lte('lat', validatedBbox.maxLat)
                .gte('lng', validatedBbox.minLng)
                .lte('lng', validatedBbox.maxLng);
        }

        const { data: reports } = await reportQuery;

        // Convert reports to hotspot format (sanitize user data)
        const reportHotspots = (reports || []).map(report => ({
            id: report.id,
            name: `User Report: ${String(report.category).substring(0, 50)}`,
            category: report.category,
            severity: Math.min(Math.max(Number(report.severity) || 1, 1), 5), // Clamp 1-5
            lat: Number(report.lat),
            lng: Number(report.lng),
            radius_m: 50,
            source: 'user',
            created_at: report.created_at,
        }));

        return NextResponse.json({
            hotspots: [...(hotspots || []), ...reportHotspots],
        });

    } catch (error) {
        console.error('[HOTSPOTS] Unexpected error:', error instanceof Error ? error.message : 'Unknown');
        return NextResponse.json(
            {
                error: 'Internal server error',
                message: 'An unexpected error occurred. Please try again.'
            },
            { status: 500 }
        );
    }
}
