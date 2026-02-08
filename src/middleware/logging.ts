import { Request, Response, NextFunction } from 'express';

/**
 * Request logging middleware
 */
export function requestLogger(req: Request, _res: Response, next: NextFunction): void {
    const timestamp = new Date().toISOString();
    const method = req.method;
    const path = req.path;
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    
    console.log(`[${timestamp}] ${method} ${path} - IP: ${ip}`);
    
    next();
}

/**
 * Response time logging middleware
 */
export function responseTimeLogger(req: Request, res: Response, next: NextFunction): void {
    const startTime = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] ${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
    });

    next();
}

/**
 * Error logging middleware
 */
export function errorLogger(err: Error, req: Request, _res: Response, next: NextFunction): void {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] ERROR ${req.method} ${req.path}:`, err.message);
    console.error(err.stack);
    next(err);
}

export default {
    requestLogger,
    responseTimeLogger,
    errorLogger,
};