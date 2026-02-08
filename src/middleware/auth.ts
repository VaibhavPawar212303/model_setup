import { Request, Response, NextFunction } from 'express';
import { isValidApiKey, getApiKeyInfo } from '../config';

// Routes that don't require authentication
const PUBLIC_ROUTES = ['/health', '/'];

/**
 * API Key Authentication Middleware
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
    // Skip auth for public routes
    if (PUBLIC_ROUTES.includes(req.path)) {
        return next();
    }

    const apiKey = req.headers['x-api-key'] as string | undefined;

    if (!apiKey) {
        console.log('[Auth] ❌ No API key provided');
        res.status(401).json({
            error: 'Unauthorized',
            message: 'API key required. Add header: x-api-key',
        });
        return;
    }

    if (!isValidApiKey(apiKey)) {
        console.log('[Auth] ❌ Invalid API key');
        res.status(403).json({
            error: 'Forbidden',
            message: 'Invalid API key',
        });
        return;
    }

    const keyInfo = getApiKeyInfo(apiKey);
    console.log(`[Auth] ✅ Authenticated: ${keyInfo?.name}`);

    // Attach key info to request for later use
    (req as any).apiKeyInfo = keyInfo;

    next();
}

/**
 * Optional: Rate limit by API key
 */
export function getApiKeyFromRequest(req: Request): string | undefined {
    return req.headers['x-api-key'] as string | undefined;
}

export default authenticate;