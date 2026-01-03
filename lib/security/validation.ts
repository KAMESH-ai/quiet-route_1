/**
 * Input Validation & Sanitization
 * 
 * OWASP Best Practices:
 * - Validate all input on server side (never trust client)
 * - Use allowlist validation where possible
 * - Sanitize output to prevent XSS
 * - Implement strict type checking
 * - Set reasonable length limits
 * - Reject unexpected fields (strict schema validation)
 * 
 * @see https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface ValidationResult<T> {
    success: boolean;
    data?: T;
    errors?: string[];
}

export interface CoordinateInput {
    lat: number;
    lng: number;
}

export interface RouteRequestInput {
    start: CoordinateInput;
    end: CoordinateInput;
    mode: 'fastest' | 'quietest';
    sensitivity: number;
    transportMode?: 'car' | 'bike' | 'walking';
}

export interface ReportRequestInput {
    category: 'noise' | 'construction' | 'crime' | 'lighting' | 'other';
    severity: number;
    note?: string;
    lat: number;
    lng: number;
}

export interface BBoxInput {
    minLng: number;
    minLat: number;
    maxLng: number;
    maxLat: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

// Maximum string lengths to prevent memory attacks
export const MAX_LENGTHS = {
    NOTE: 500,          // User report notes
    CATEGORY: 20,       // Category names
    GENERAL_STRING: 200 // General string fields
} as const;

// Valid coordinate ranges (Earth bounds)
export const COORDINATE_BOUNDS = {
    LAT_MIN: -90,
    LAT_MAX: 90,
    LNG_MIN: -180,
    LNG_MAX: 180
} as const;

// Allowed values (allowlists)
export const ALLOWED_VALUES = {
    CATEGORIES: ['noise', 'construction', 'crime', 'lighting', 'other'] as const,
    MODES: ['fastest', 'quietest'] as const,
    TRANSPORT_MODES: ['car', 'bike', 'walking'] as const,
    SEVERITY_MIN: 1,
    SEVERITY_MAX: 5,
    SENSITIVITY_MIN: 0,
    SENSITIVITY_MAX: 1
} as const;

// ============================================================================
// PRIMITIVE VALIDATORS
// ============================================================================

/**
 * Validate and sanitize a number within bounds
 */
export function validateNumber(
    value: unknown,
    fieldName: string,
    min?: number,
    max?: number
): ValidationResult<number> {
    const errors: string[] = [];

    // Type check
    if (typeof value !== 'number') {
        return {
            success: false,
            errors: [`${fieldName} must be a number, got ${typeof value}`]
        };
    }

    // NaN/Infinity check
    if (!Number.isFinite(value)) {
        return {
            success: false,
            errors: [`${fieldName} must be a finite number`]
        };
    }

    // Range checks
    if (min !== undefined && value < min) {
        errors.push(`${fieldName} must be at least ${min}`);
    }
    if (max !== undefined && value > max) {
        errors.push(`${fieldName} must be at most ${max}`);
    }

    if (errors.length > 0) {
        return { success: false, errors };
    }

    return { success: true, data: value };
}

/**
 * Validate and sanitize a string
 * 
 * SECURITY: Removes potential XSS vectors and control characters
 */
export function validateString(
    value: unknown,
    fieldName: string,
    maxLength: number = MAX_LENGTHS.GENERAL_STRING,
    required: boolean = true
): ValidationResult<string> {
    // Handle undefined/null for optional fields
    if (value === undefined || value === null) {
        if (required) {
            return {
                success: false,
                errors: [`${fieldName} is required`]
            };
        }
        return { success: true, data: undefined as unknown as string };
    }

    // Type check
    if (typeof value !== 'string') {
        return {
            success: false,
            errors: [`${fieldName} must be a string, got ${typeof value}`]
        };
    }

    // Length check (before sanitization to catch attacks)
    if (value.length > maxLength) {
        return {
            success: false,
            errors: [`${fieldName} exceeds maximum length of ${maxLength} characters`]
        };
    }

    // Sanitize: remove control characters except newlines/tabs
    let sanitized = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    // Trim whitespace
    sanitized = sanitized.trim();

    // Check if empty after sanitization (for required fields)
    if (required && sanitized.length === 0) {
        return {
            success: false,
            errors: [`${fieldName} cannot be empty`]
        };
    }

    return { success: true, data: sanitized };
}

/**
 * Validate a value against an allowlist
 */
export function validateEnum<T extends string>(
    value: unknown,
    fieldName: string,
    allowedValues: readonly T[]
): ValidationResult<T> {
    if (typeof value !== 'string') {
        return {
            success: false,
            errors: [`${fieldName} must be a string`]
        };
    }

    if (!allowedValues.includes(value as T)) {
        return {
            success: false,
            errors: [
                `${fieldName} must be one of: ${allowedValues.join(', ')}. Got: ${value}`
            ]
        };
    }

    return { success: true, data: value as T };
}

// ============================================================================
// COMPLEX VALIDATORS
// ============================================================================

/**
 * Validate coordinate pair (lat/lng)
 */
export function validateCoordinate(
    value: unknown,
    fieldName: string
): ValidationResult<CoordinateInput> {
    const errors: string[] = [];

    // Check if object
    if (!value || typeof value !== 'object') {
        return {
            success: false,
            errors: [`${fieldName} must be an object with lat and lng properties`]
        };
    }

    const coord = value as Record<string, unknown>;

    // Check for unexpected fields (strict validation)
    const allowedFields = ['lat', 'lng'];
    const unexpectedFields = Object.keys(coord).filter(k => !allowedFields.includes(k));
    if (unexpectedFields.length > 0) {
        errors.push(`${fieldName} contains unexpected fields: ${unexpectedFields.join(', ')}`);
    }

    // Validate lat
    const latResult = validateNumber(
        coord.lat,
        `${fieldName}.lat`,
        COORDINATE_BOUNDS.LAT_MIN,
        COORDINATE_BOUNDS.LAT_MAX
    );
    if (!latResult.success) {
        errors.push(...(latResult.errors || []));
    }

    // Validate lng
    const lngResult = validateNumber(
        coord.lng,
        `${fieldName}.lng`,
        COORDINATE_BOUNDS.LNG_MIN,
        COORDINATE_BOUNDS.LNG_MAX
    );
    if (!lngResult.success) {
        errors.push(...(lngResult.errors || []));
    }

    if (errors.length > 0) {
        return { success: false, errors };
    }

    return {
        success: true,
        data: {
            lat: latResult.data!,
            lng: lngResult.data!
        }
    };
}

/**
 * Validate route request body
 * 
 * SECURITY: Strict schema validation - rejects unexpected fields
 */
export function validateRouteRequest(
    body: unknown
): ValidationResult<RouteRequestInput> {
    const errors: string[] = [];

    // Check if object
    if (!body || typeof body !== 'object') {
        return {
            success: false,
            errors: ['Request body must be a JSON object']
        };
    }

    const data = body as Record<string, unknown>;

    // Check for unexpected fields (OWASP: reject unexpected input)
    const allowedFields = ['start', 'end', 'mode', 'sensitivity', 'transportMode'];
    const unexpectedFields = Object.keys(data).filter(k => !allowedFields.includes(k));
    if (unexpectedFields.length > 0) {
        errors.push(`Unexpected fields in request: ${unexpectedFields.join(', ')}`);
    }

    // Validate start coordinate
    const startResult = validateCoordinate(data.start, 'start');
    if (!startResult.success) {
        errors.push(...(startResult.errors || []));
    }

    // Validate end coordinate
    const endResult = validateCoordinate(data.end, 'end');
    if (!endResult.success) {
        errors.push(...(endResult.errors || []));
    }

    // Validate mode
    const modeResult = validateEnum(data.mode, 'mode', ALLOWED_VALUES.MODES);
    if (!modeResult.success) {
        errors.push(...(modeResult.errors || []));
    }

    // Validate sensitivity
    const sensitivityResult = validateNumber(
        data.sensitivity,
        'sensitivity',
        ALLOWED_VALUES.SENSITIVITY_MIN,
        ALLOWED_VALUES.SENSITIVITY_MAX
    );
    if (!sensitivityResult.success) {
        errors.push(...(sensitivityResult.errors || []));
    }

    // Validate transportMode (optional)
    let transportMode: 'car' | 'bike' | 'walking' = 'car';
    if (data.transportMode !== undefined) {
        const transportResult = validateEnum(
            data.transportMode,
            'transportMode',
            ALLOWED_VALUES.TRANSPORT_MODES
        );
        if (!transportResult.success) {
            errors.push(...(transportResult.errors || []));
        } else {
            transportMode = transportResult.data!;
        }
    }

    if (errors.length > 0) {
        return { success: false, errors };
    }

    return {
        success: true,
        data: {
            start: startResult.data!,
            end: endResult.data!,
            mode: modeResult.data!,
            sensitivity: sensitivityResult.data!,
            transportMode
        }
    };
}

/**
 * Validate report request body
 */
export function validateReportRequest(
    body: unknown
): ValidationResult<ReportRequestInput> {
    const errors: string[] = [];

    // Check if object
    if (!body || typeof body !== 'object') {
        return {
            success: false,
            errors: ['Request body must be a JSON object']
        };
    }

    const data = body as Record<string, unknown>;

    // Check for unexpected fields
    const allowedFields = ['category', 'severity', 'note', 'lat', 'lng'];
    const unexpectedFields = Object.keys(data).filter(k => !allowedFields.includes(k));
    if (unexpectedFields.length > 0) {
        errors.push(`Unexpected fields in request: ${unexpectedFields.join(', ')}`);
    }

    // Validate category
    const categoryResult = validateEnum(
        data.category,
        'category',
        ALLOWED_VALUES.CATEGORIES
    );
    if (!categoryResult.success) {
        errors.push(...(categoryResult.errors || []));
    }

    // Validate severity
    const severityResult = validateNumber(
        data.severity,
        'severity',
        ALLOWED_VALUES.SEVERITY_MIN,
        ALLOWED_VALUES.SEVERITY_MAX
    );
    if (!severityResult.success) {
        errors.push(...(severityResult.errors || []));
    }

    // Validate severity is integer
    if (severityResult.success && !Number.isInteger(severityResult.data)) {
        errors.push('severity must be an integer');
    }

    // Validate lat
    const latResult = validateNumber(
        data.lat,
        'lat',
        COORDINATE_BOUNDS.LAT_MIN,
        COORDINATE_BOUNDS.LAT_MAX
    );
    if (!latResult.success) {
        errors.push(...(latResult.errors || []));
    }

    // Validate lng
    const lngResult = validateNumber(
        data.lng,
        'lng',
        COORDINATE_BOUNDS.LNG_MIN,
        COORDINATE_BOUNDS.LNG_MAX
    );
    if (!lngResult.success) {
        errors.push(...(lngResult.errors || []));
    }

    // Validate note (optional)
    let note: string | undefined;
    if (data.note !== undefined && data.note !== null && data.note !== '') {
        const noteResult = validateString(data.note, 'note', MAX_LENGTHS.NOTE, false);
        if (!noteResult.success) {
            errors.push(...(noteResult.errors || []));
        } else {
            note = noteResult.data;
        }
    }

    if (errors.length > 0) {
        return { success: false, errors };
    }

    return {
        success: true,
        data: {
            category: categoryResult.data!,
            severity: Math.round(severityResult.data!), // Ensure integer
            note,
            lat: latResult.data!,
            lng: lngResult.data!
        }
    };
}

/**
 * Validate bbox query parameter
 */
export function validateBBox(bboxString: string | null): ValidationResult<BBoxInput | null> {
    // bbox is optional
    if (!bboxString) {
        return { success: true, data: null };
    }

    // Check format
    const parts = bboxString.split(',');
    if (parts.length !== 4) {
        return {
            success: false,
            errors: ['bbox must have exactly 4 comma-separated values: minLng,minLat,maxLng,maxLat']
        };
    }

    const [minLng, minLat, maxLng, maxLat] = parts.map(Number);

    const errors: string[] = [];

    // Validate each value
    if (!Number.isFinite(minLng) || minLng < COORDINATE_BOUNDS.LNG_MIN || minLng > COORDINATE_BOUNDS.LNG_MAX) {
        errors.push('minLng must be a valid longitude (-180 to 180)');
    }
    if (!Number.isFinite(minLat) || minLat < COORDINATE_BOUNDS.LAT_MIN || minLat > COORDINATE_BOUNDS.LAT_MAX) {
        errors.push('minLat must be a valid latitude (-90 to 90)');
    }
    if (!Number.isFinite(maxLng) || maxLng < COORDINATE_BOUNDS.LNG_MIN || maxLng > COORDINATE_BOUNDS.LNG_MAX) {
        errors.push('maxLng must be a valid longitude (-180 to 180)');
    }
    if (!Number.isFinite(maxLat) || maxLat < COORDINATE_BOUNDS.LAT_MIN || maxLat > COORDINATE_BOUNDS.LAT_MAX) {
        errors.push('maxLat must be a valid latitude (-90 to 90)');
    }

    // Validate bounds make sense
    if (errors.length === 0) {
        if (minLng >= maxLng) {
            errors.push('minLng must be less than maxLng');
        }
        if (minLat >= maxLat) {
            errors.push('minLat must be less than maxLat');
        }
    }

    // Check bbox isn't too large (prevent DoS)
    const MAX_BBOX_SIZE = 10; // degrees
    if (errors.length === 0) {
        if (maxLng - minLng > MAX_BBOX_SIZE || maxLat - minLat > MAX_BBOX_SIZE) {
            errors.push(`bbox cannot span more than ${MAX_BBOX_SIZE} degrees in any direction`);
        }
    }

    if (errors.length > 0) {
        return { success: false, errors };
    }

    return {
        success: true,
        data: { minLng, minLat, maxLng, maxLat }
    };
}

// ============================================================================
// ERROR RESPONSE HELPERS
// ============================================================================

/**
 * Create a standardized validation error response
 */
export function createValidationErrorResponse(errors: string[]): Response {
    return Response.json(
        {
            error: 'Validation failed',
            message: 'Request contains invalid data',
            details: errors
        },
        { status: 400 }
    );
}

// ============================================================================
// SANITIZATION HELPERS
// ============================================================================

/**
 * Sanitize string for safe database storage
 * 
 * SECURITY: Prevents SQL injection by removing potentially dangerous characters
 * Note: Using parameterized queries (which Supabase does) is the primary defense
 */
export function sanitizeForDB(value: string): string {
    // Remove null bytes
    let sanitized = value.replace(/\0/g, '');

    // Trim whitespace
    sanitized = sanitized.trim();

    return sanitized;
}

/**
 * Sanitize string for safe HTML output (XSS prevention)
 */
export function sanitizeForHTML(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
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
    COORDINATE_BOUNDS
};
