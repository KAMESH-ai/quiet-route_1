/**
 * Security Utilities Index
 * 
 * Central export for all security-related functionality.
 * Import from '@/lib/security' for clean imports.
 */

// Rate Limiting
export {
    checkRateLimit,
    withRateLimit,
    getClientIP,
    createRateLimitResponse,
    RATE_LIMITS,
    type RateLimitConfig,
    type RateLimitResult
} from './rate-limit';

// Input Validation
export {
    validateRouteRequest,
    validateReportRequest,
    validateBBox,
    validateCoordinate,
    validateNumber,
    validateString,
    validateEnum,
    createValidationErrorResponse,
    sanitizeForDB,
    sanitizeForHTML,
    ALLOWED_VALUES,
    MAX_LENGTHS,
    COORDINATE_BOUNDS,
    type ValidationResult,
    type CoordinateInput,
    type RouteRequestInput,
    type ReportRequestInput,
    type BBoxInput
} from './validation';

// API Key Security
export {
    validateAPIKeyConfig,
    maskAPIKey,
    logAPIKeyUsage,
    checkAPIKeyHealth,
    API_KEY_CONFIG,
    type APIKeyValidationResult
} from './api-keys';
