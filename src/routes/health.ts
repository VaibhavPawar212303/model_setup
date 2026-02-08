// ============================================
// 💚 HEALTH ROUTES - src/routes/health.ts
// ============================================

import { Router, Request, Response } from 'express';
import config from '../config';
import { checkOllama } from '../services/ollama';
import { listAgents, getAllPromptVersions } from '../prompts';
import { HealthResponse } from '../types';

const router = Router();

/**
 * GET /health
 * System health check
 */
router.get('/health', async (_req: Request, res: Response) => {
    try {
        const ollamaData = await checkOllama();
        
        const response: HealthResponse = {
            status: 'ok',
            model: config.MODEL,
            agents: listAgents().map(a => a.id),
            promptVersions: getAllPromptVersions(),
            availableModels: ollamaData.models?.map(m => m.name) || [],
        };

        res.json(response);
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error instanceof Error ? error.message : 'Unknown error',
            hint: 'Is Ollama running? Try: ollama serve',
        });
    }
});

/**
 * GET /agents
 * List all available agents
 */
router.get('/agents', (_req: Request, res: Response) => {
    const agents = listAgents();
    res.json({ agents });
});

/**
 * GET /agents/:type
 * Get specific agent info
 */
router.get('/agents/:type', (req: Request, res: Response) => {
    const { type } = req.params;
    const agents = listAgents();
    const agent = agents.find(a => a.id === type);

    if (!agent) {
        return res.status(404).json({
            error: `Agent not found: ${type}`,
            available: agents.map(a => a.id),
        });
    }

    res.json({ agent });
});

/**
 * GET /prompts/versions
 * Get all prompt versions
 */
router.get('/prompts/versions', (_req: Request, res: Response) => {
    res.json({ versions: getAllPromptVersions() });
});

export default router;