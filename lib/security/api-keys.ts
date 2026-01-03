/**
 * API Key Security Management
 * 
 * OWASP Best Practices for API Keys:
 * - Never expose API keys client-side
 * - Store keys only in environment variables
 * - Validate key format before use
 * - Log key usage (masked) for audit trails
 * - Implement key rotation strategy
 * - Use separate keys for different environments
 * 
 * @see https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html
 */

// ============================================================================
// CONFIGURATION
// ============================================================================

export const API_KEY_CONFIG = {
    /** Required environment variables for the application */
    REQUIRED_KEYS: ['ORS_API_KEY'] as const,

    /** Optional environment variables */
    OPTIONAL_KEYS: [
        'NEXT_PUBLIC_SUPABASE_URL',
        'NEXT_PUBLIC_SUPABASE_ANON_KEY'
    ] as const,

    /** Minimum key length for security */
    MIN_KEY_LENGTH: 10,

    /** Keys that are safe to expose to client (prefixed with NEXT_PUBLIC_) */
    CLIENT_SAFE_PREFIX: 'NEXT_PUBLIC_',
} as const;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface APIKeyValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
}

interface KeyHealthStatus {
    key: string;
    configured: boolean;
    isClientSafe: boolean;
    masked: string;
}

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate that all required API keys are configured
 * 
 * SECURITY: Call this at application startup to catch misconfigurations
 */
export function validateAPIKeyConfig(): APIKeyValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check required keys
    for (const keyName of API_KEY_CONFIG.REQUIRED_KEYS) {
        const value = process.env[keyName];

        if (!value) {
            // Allow missing keys during build (Vercel builds without env vars)
            if (process.env.NODE_ENV === 'production') {
                warnings.push(`${keyName} is not configured - some features may not work`);
            } else {
                errors.push(`Missing required environment variable: ${keyName}`);
            }
            continue;
        }

        // Check key length
        if (value.length < API_KEY_CONFIG.MIN_KEY_LENGTH) {
            errors.push(`${keyName} appears too short (${value.length} chars) - may be invalid`);
        }

        // Warn if key looks like a placeholder
        if (isPlaceholderKey(value)) {
            warnings.push(`${keyName} appears to be a placeholder value`);
        }
    }

    // Check optional keys
    for (const keyName of API_KEY_CONFIG.OPTIONAL_KEYS) {
        const value = process.env[keyName];

        if (!value) {
            warnings.push(`${keyName} is not configured - related features will be disabled`);
        }
    }

    // Security check: ensure no server keys are accidentally exposed
    if (typeof window !== 'undefined') {
        // This code should never run client-side, but check anyway
        for (const keyName of API_KEY_CONFIG.REQUIRED_KEYS) {
            if (!keyName.startsWith(API_KEY_CONFIG.CLIENT_SAFE_PREFIX)) {
                // Server key accessed client-side - this is a critical error
                errors.push(`SECURITY ERROR: ${keyName} should not be accessible client-side`);
            }
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings
    };
}

/**
 * Check if a key value looks like a placeholder
 */
function isPlaceholderKey(value: string): boolean {
    const placeholderPatterns = [
        /^your[_-]?/i,
        /^xxx+$/i,
        /^placeholder/i,
        /^test[_-]?key/i,
        /^example/i,
        /^change[_-]?me/i,
        /^<.*>$/,
        /^\[.*\]$/,
        /^\{.*\}$/
    ];

    return placeholderPatterns.some(pattern => pattern.test(value));
}

// ============================================================================
// MASKING FUNCTIONS
// ============================================================================

/**
 * Mask an API key for safe logging
 * 
 * SECURITY: Never log full API keys - always mask them
 * 
 * @example
 * maskAPIKey('sk-12345678901234567890') => 'sk-1234...7890'
 */
export function maskAPIKey(key: string | undefined): string {
    if (!key) return '[not set]';
    if (key.length < 8) return '[invalid]';

    const visibleChars = Math.min(4, Math.floor(key.length / 4));
    const prefix = key.substring(0, visibleChars);
    const suffix = key.substring(key.length - visibleChars);

    return `${prefix}...${suffix}`;
}

// ============================================================================
// LOGGING FUNCTIONS
// ============================================================================

/**
 * Log API key usage for audit trail (with masking)
 * 
 * SECURITY: All key usage should be logged for audit purposes
 */
export function logAPIKeyUsage(
    keyName: string,
    action: 'access' | 'validate' | 'error',
    details?: string
): void {
    const timestamp = new Date().toISOString();
    const maskedKey = maskAPIKey(process.env[keyName]);

    // Only log in development or for errors
    if (process.env.NODE_ENV === 'development' || action === 'error') {
        console.log(
            `[API_KEY_AUDIT] ${timestamp} | ${action.toUpperCase()} | ` +
            `${keyName}=${maskedKey}${details ? ` | ${details}` : ''}`
        );
    }
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * Get health status of all API keys
 * 
 * SECURITY: Use this for admin dashboards or health endpoints
 */
export function checkAPIKeyHealth(): KeyHealthStatus[] {
    const allKeys = [
        ...API_KEY_CONFIG.REQUIRED_KEYS,
        ...API_KEY_CONFIG.OPTIONAL_KEYS
    ];

    return allKeys.map(keyName => ({
        key: keyName,
        configured: !!process.env[keyName],
        isClientSafe: keyName.startsWith(API_KEY_CONFIG.CLIENT_SAFE_PREFIX),
        masked: maskAPIKey(process.env[keyName])
    }));
}

// ============================================================================
// RUNTIME CHECKS
// ============================================================================

/**
 * Ensure a server-only key is not being accessed from client
 * 
 * SECURITY: Call this before using any server-side API key
 */
export function ensureServerOnly(keyName: string): void {
    if (typeof window !== 'undefined') {
        throw new Error(
            `SECURITY ERROR: ${keyName} cannot be accessed from client-side code. ` +
            `This key should only be used in API routes or server components.`
        );
    }
}

/**
 * Get API key with validation
 * 
 * SECURITY: Preferred way to access API keys - includes validation
 */
export function getSecureAPIKey(keyName: string): string {
    // Ensure not accessed from client
    ensureServerOnly(keyName);

    const value = process.env[keyName];

    if (!value) {
        logAPIKeyUsage(keyName, 'error', 'Key not configured');
        throw new Error(`API key ${keyName} is not configured`);
    }

    if (isPlaceholderKey(value)) {
        logAPIKeyUsage(keyName, 'error', 'Placeholder key detected');
        throw new Error(`API key ${keyName} appears to be a placeholder`);
    }

    logAPIKeyUsage(keyName, 'access');
    return value;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
    validateAPIKeyConfig,
    maskAPIKey,
    logAPIKeyUsage,
    checkAPIKeyHealth,
    ensureServerOnly,
    getSecureAPIKey,
    API_KEY_CONFIG
};
