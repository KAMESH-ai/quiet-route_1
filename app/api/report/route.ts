/**
 * Report API
 * 
 * SECURITY FEATURES:
 * - Rate limiting (10 requests/minute per IP) - prevents spam
 * - Strict input validation with schema enforcement
 * - Coordinate bounds checking
 * - Input sanitization (XSS prevention)
 * - Note length limiting
 * 
 * @see /lib/security for security utilities
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
    withRateLimit,
    RATE_LIMITS,
    validateReportRequest,
    createValidationErrorResponse,
    getClientIP
} from '@/lib/security';

export async function POST(request: NextRequest) {
    // -------------------------------------------------------------------------
    // SECURITY: Rate limiting check (strict for report submissions)
    // -------------------------------------------------------------------------
    const rateLimitResponse = withRateLimit(request, RATE_LIMITS.REPORT);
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

        // Strict schema validation with sanitization
        const validation = validateReportRequest(body);
        if (!validation.success) {
            console.warn(
                `[VALIDATION] Report rejected from ${getClientIP(request)}:`,
                validation.errors
            );
            return createValidationErrorResponse(validation.errors!);
        }

        const { category, severity, note, lat, lng } = validation.data!;

        const supabase = createServerSupabaseClient();

        // If Supabase is not configured, return success but don't save
        if (!supabase) {
            return NextResponse.json({
                success: true,
                report: {
                    id: 'demo-' + Date.now(),
                    category,
                    severity,
                    note,
                    lat,
                    lng,
                    created_at: new Date().toISOString(),
                },
                message: 'Demo mode - report acknowledged but not persisted'
            });
        }

        // ---------------------------------------------------------------------
        // DATABASE: Insert validated and sanitized report
        // ---------------------------------------------------------------------
        const { data, error } = await supabase
            .from('user_reports')
            .insert({
                category,
                severity,
                note: note || null,
                lat,
                lng,
            })
            .select()
            .single();

        if (error) {
            console.error('[REPORT] Database insert error:', error.message);
            return NextResponse.json(
                {
                    error: 'Report submission failed',
                    message: 'Unable to save your report. Please try again later.'
                },
                { status: 503 }
            );
        }

        // Log successful submission (no PII)
        console.log(`[REPORT] New ${category} report submitted at (${lat.toFixed(4)}, ${lng.toFixed(4)})`);

        return NextResponse.json({
            success: true,
            report: data,
        });

    } catch (error) {
        console.error('[REPORT] Unexpected error:', error instanceof Error ? error.message : 'Unknown');
        return NextResponse.json(
            {
                error: 'Internal server error',
                message: 'An unexpected error occurred. Please try again.'
            },
            { status: 500 }
        );
    }
}
