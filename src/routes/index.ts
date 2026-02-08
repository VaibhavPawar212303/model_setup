// ============================================
// 🛣️ ROUTES INDEX - src/routes/index.ts
// Route aggregator
// ============================================

import { Router } from 'express';
import healthRoutes from './health';
import analyzeRoutes from './analyze';

const router = Router();

// Health & Info routes
router.use('/', healthRoutes);

// Analysis routes
router.use('/', analyzeRoutes);

// Root endpoint
router.get('/', (_req, res) => {
    res.json({
        name: 'Multi-Agent Test Analyzer',
        version: '1.0.0',
        endpoints: {
            health: 'GET /health',
            agents: 'GET /agents',
            analyze: 'POST /analyze (auto-detect)',
            cypress: 'POST /cypress',
            playwright: 'POST /playwright',
            jest: 'POST /jest',
            agent: 'POST /agent/:type',
        },
        documentation: 'https://github.com/your-repo/test-analyzer',
    });
});

export default router;