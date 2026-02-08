import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import config, { validateConfig } from './config';
import { authenticate } from './middleware/auth';
import { requestLogger, responseTimeLogger, errorLogger } from './middleware/logging';
import routes from './routes';
import { listAgents, getAllPromptVersions } from './prompts';

// ============================================
// VALIDATE CONFIGURATION
// ============================================
try {
    validateConfig();
} catch (error) {
    console.error('❌ Configuration Error:', error);
    process.exit(1);
}

// ============================================
// CREATE EXPRESS APP
// ============================================
const app = express();

// ============================================
// MIDDLEWARE SETUP
// ============================================

// Disable timeout for long-running requests - FIXED
app.use((req, res, next) => {
    req.setTimeout(0); // Disable request timeout
    // Remove res.setTimeout(0) - it causes connection issues
    next();
});

// Security - Updated for SSE
app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for SSE
    crossOriginEmbedderPolicy: false,
}));

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'x-api-key'],
    credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));

// Rate limiting - exempt SSE streaming endpoints
const limiter = rateLimit({
    windowMs: config.RATE_LIMIT.windowMs,
    max: config.RATE_LIMIT.max,
    message: { error: 'Too many requests. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
        // Skip rate limiting for streaming endpoints to avoid interruptions
        const streamingPaths = ['/cypress', '/playwright', '/jest', '/analyze'];
        return streamingPaths.some(path => req.path.includes(path));
    }
});

app.use(limiter);

// Logging
app.use(requestLogger);
app.use(responseTimeLogger);

// Authentication
app.use(authenticate);

// ============================================
// ROUTES
// ============================================
app.use('/', routes);

// ============================================
// ERROR HANDLING
// ============================================
app.use(errorLogger);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Global error handler:', err);
    
    if (!res.headersSent) {
        res.status(500).json({
            error: 'Internal Server Error',
            message: err.message,
        });
    }
});

// ============================================
// START SERVER
// ============================================
const server = app.listen(config.PORT, () => {
    // Disable all timeouts for long-running AI responses
    server.timeout = 600000; // 0 = no timeout
    server.keepAliveTimeout = 0; // 0 = no timeout  
    server.headersTimeout = 0; // 0 = no timeout
    
    // For Node.js 18+
    if ('requestTimeout' in server) {
        (server as any).requestTimeout = 0;
    }

    const agents = listAgents();
    const versions = getAllPromptVersions();

    console.log(`
╔══════════════════════════════════════════════════════════════════╗
║           🤖 MULTI-AGENT TEST ANALYZER                           
║                    Production Ready                              ║
╠══════════════════════════════════════════════════════════════════╣
║  Server:    http://localhost:${config.PORT}                             
║  Model:     ${config.MODEL.padEnd(40)}       
║  Timeouts:  ♾️  DISABLED (for long AI responses)                
╠══════════════════════════════════════════════════════════════════╣
║  AGENTS:                                                         ║
${agents.map(a => `║• ${a.name.padEnd(20)} v${versions[a.id]}`).join('\n')}
╠══════════════════════════════════════════════════════════════════╣
║  ENDPOINTS:                                                      ║
║    GET  /health         - System health                          ║
║    GET  /agents         - List agents                            ║
║    POST /analyze        - Auto-route analysis                    ║
║    POST /cypress        - Cypress specialist                     ║
║    POST /playwright     - Playwright specialist                  ║                     
╠══════════════════════════════════════════════════════════════════╣
║  🔑 API KEY:                                                     
║  ${config.API_KEYS[0].key}                                       ║
╚══════════════════════════════════════════════════════════════════╝

✅ Server is running with infinite timeouts for AI streaming...
    `);
});

// ============================================
// GRACEFUL SHUTDOWN
// ============================================
process.on('SIGTERM', () => {
    console.log('\n⏳ SIGTERM received. Shutting down gracefully...');
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('\n⏳ SIGINT received. Shutting down gracefully...');
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

export default app;