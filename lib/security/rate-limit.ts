/**
 * Rate Limiting Implementation
 * 
 * OWASP Best Practices:
 * - Implement rate limiting to prevent DoS and brute force attacks
 * - Use sliding window algorithm for fair rate limiting
 * - Support both IP-based and user-based limiting
 * - Return appropriate 429 status with Retry-After header
 * 
 * @see https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html
 */

import { NextRequest, NextResponse } from 'next/server';

// ============================================================================
// CONFIGURATION
// ============================================================================

export interface RateLimitConfig {
    /** Maximum number of requests allowed in the window */
    maxRequests: number;
    /** Time window in seconds */
    windowSeconds: number;
    /** Identifier for the rate limit (for logging) */
    identifier?: string;
}

// Default rate limit configurations for different endpoint types
export const RATE_LIMITS = {
    /** Route computation - expensive operation, strict limit */
    ROUTE: { maxRequests: 20, windowSeconds: 60, identifier: 'route' },
    /** Hotspots fetch - read operation, moderate limit */
    HOTSPOTS: { maxRequests: 60, windowSeconds: 60, identifier: 'hotspots' },
    /** Report submission - write operation, strict limit to prevent spam */
    REPORT: { maxRequests: 10, windowSeconds: 60, identifier: 'report' },
    /** General API - fallback */
    DEFAULT: { maxRequests: 100, windowSeconds: 60, identifier: 'default' },
} as const;

// ============================================================================
// IN-MEMORY STORE (Suitable for serverless, resets on cold start)
// For production with multiple instances, use Redis/Upstash
// ============================================================================

interface RateLimitEntry {
    count: number;
    resetTime: number;
}

// Map structure: { [identifier-ip]: RateLimitEntry }
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup old entries periodically (every 5 minutes)
const CLEANUP_INTERVAL = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanupExpiredEntries(): void {
    const now = Date.now();
    if (now - lastCleanup < CLEANUP_INTERVAL) return;

    lastCleanup = now;
    // Use Array.from for broader TypeScript compatibility
    Array.from(rateLimitStore.entries()).forEach(([key, entry]) => {
        if (entry.resetTime < now) {
            rateLimitStore.delete(key);
        }
    });
}

// ============================================================================
// IP EXTRACTION (Secure handling of proxy headers)
// ============================================================================

/**
 * Securely extract client IP address
 * 
 * SECURITY NOTES:
 * - x-forwarded-for can be spoofed, but Vercel/Cloudflare set it correctly
 * - We take the first IP (original client) from x-forwarded-for chain
 * - Fallback to x-real-ip, then to 'unknown'
 */
export function getClientIP(request: NextRequest): string {
    // Vercel and most proxies set x-forwarded-for
    const forwardedFor = request.headers.get('x-forwarded-for');
    if (forwardedFor) {
        // Take first IP in chain (original client)
        const firstIP = forwardedFor.split(',')[0].trim();
        // Basic validation - should look like an IP
        if (isValidIPFormat(firstIP)) {
            return firstIP;
        }
    }

    // Fallback to x-real-ip (set by some proxies)
    const realIP = request.headers.get('x-real-ip');
    if (realIP && isValidIPFormat(realIP)) {
        return realIP;
    }

    // Vercel-specific header
    const vercelIP = request.headers.get('x-vercel-forwarded-for');
    if (vercelIP) {
        const firstIP = vercelIP.split(',')[0].trim();
        if (isValidIPFormat(firstIP)) {
            return firstIP;
        }
    }

    return 'unknown';
}

/**
 * Basic IP format validation (IPv4 and IPv6)
 */
function isValidIPFormat(ip: string): boolean {
    // IPv4 pattern
    const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    // IPv6 pattern (simplified)
    const ipv6Pattern = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;
    // Localhost
    if (ip === '::1' || ip === '127.0.0.1' || ip === 'localhost') {
        return true;
    }
    return ipv4Pattern.test(ip) || ipv6Pattern.test(ip);
}

// ============================================================================
// RATE LIMITING FUNCTIONS
// ============================================================================

export interface RateLimitResult {
    success: boolean;
    remaining: number;
    resetTime: number;
    retryAfter?: number;
}

/**
 * Check if a request should be rate limited
 */
export function checkRateLimit(
    ip: string,
    config: RateLimitConfig
): RateLimitResult {
    cleanupExpiredEntries();

    const key = `${config.identifier || 'default'}-${ip}`;
    const now = Date.now();
    const windowMs = config.windowSeconds * 1000;
    const resetTime = now + windowMs;

    const entry = rateLimitStore.get(key);

    // No existing entry - create new one
    if (!entry || entry.resetTime < now) {
        rateLimitStore.set(key, { count: 1, resetTime });
        return {
            success: true,
            remaining: config.maxRequests - 1,
            resetTime,
        };
    }

    // Existing entry - check limit
    if (entry.count >= config.maxRequests) {
        const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
        return {
            success: false,
            remaining: 0,
            resetTime: entry.resetTime,
            retryAfter,
        };
    }

    // Increment counter
    entry.count++;
    return {
        success: true,
        remaining: config.maxRequests - entry.count,
        resetTime: entry.resetTime,
    };
}

/**
 * Create a rate-limited error response with proper headers
 * 
 * OWASP: Return 429 Too Many Requests with Retry-After header
 */
export function createRateLimitResponse(
    result: RateLimitResult,
    identifier: string
): NextResponse {
    const response = NextResponse.json(
        {
            error: 'Too many requests',
            message: `Rate limit exceeded for ${identifier}. Please try again later.`,
            retryAfter: result.retryAfter,
        },
        { status: 429 }
    );

    // Set standard rate limit headers
    response.headers.set('Retry-After', String(result.retryAfter || 60));
    response.headers.set('X-RateLimit-Limit', String(RATE_LIMITS.DEFAULT.maxRequests));
    response.headers.set('X-RateLimit-Remaining', '0');
    response.headers.set('X-RateLimit-Reset', String(Math.ceil(result.resetTime / 1000)));

    return response;
}

/**
 * Middleware-style rate limit checker
 * Returns null if allowed, NextResponse if rate limited
 */
export function withRateLimit(
    request: NextRequest,
    config: RateLimitConfig
): NextResponse | null {
    const ip = getClientIP(request);
    const result = checkRateLimit(ip, config);

    if (!result.success) {
        console.warn(
            `[RATE_LIMIT] IP ${ip} exceeded limit for ${config.identifier}: ` +
            `${config.maxRequests} requests per ${config.windowSeconds}s`
        );
        return createRateLimitResponse(result, config.identifier || 'api');
    }

    return null;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
    checkRateLimit,
    withRateLimit,
    getClientIP,
    createRateLimitResponse,
    RATE_LIMITS,
};
