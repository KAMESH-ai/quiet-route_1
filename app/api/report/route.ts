import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

interface ReportInput {
    category: 'noise' | 'construction' | 'crime' | 'lighting' | 'other';
    severity: number;
    note?: string;
    lat: number;
    lng: number;
}

export async function POST(request: NextRequest) {
    try {
        const body: ReportInput = await request.json();
        const { category, severity, note, lat, lng } = body;

        // Validate inputs
        const validCategories = ['noise', 'construction', 'crime', 'lighting', 'other'];
        if (!validCategories.includes(category)) {
            return NextResponse.json(
                { error: 'Invalid category' },
                { status: 400 }
            );
        }

        if (typeof severity !== 'number' || severity < 1 || severity > 5) {
            return NextResponse.json(
                { error: 'Severity must be between 1 and 5' },
                { status: 400 }
            );
        }

        if (typeof lat !== 'number' || typeof lng !== 'number') {
            return NextResponse.json(
                { error: 'Invalid coordinates' },
                { status: 400 }
            );
        }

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
                message: 'Demo mode - report not saved to database'
            });
        }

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
            console.error('Error inserting report:', error);
            return NextResponse.json(
                { error: 'Failed to save report' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            report: data,
        });

    } catch (error) {
        console.error('Report API error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
