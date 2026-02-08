// ============================================
// ⚙️ CONFIGURATION - src/config/index.ts
// ============================================

import { v4 as uuidv4 } from 'uuid';
import { Config, ApiKey } from '../types';

// ============================================
// API KEY GENERATION
// ============================================
function generateApiKey(name: string): ApiKey {
    return {
        key: process.env.API_KEY || `pk_live_${uuidv4().replace(/-/g, '').slice(0, 32)}`,
        name,
        createdAt: new Date().toISOString(),
    };
}

// ============================================
// MAIN CONFIGURATION
// ============================================
export const config: Config = {
    // Server
    PORT: parseInt(process.env.PORT || '3000'),
    
    // Ollama
    OLLAMA_URL: process.env.OLLAMA_URL || 'http://localhost:11434',
    MODEL: process.env.MODEL || 'llama3.2:1b',

    // API Keys
    API_KEYS: [
        generateApiKey('Primary Key'),
        // Add more keys as needed
        // generateApiKey('Secondary Key'),
    ],

    // Rate Limiting
    RATE_LIMIT: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || '900000'), // 15 minutes
        max: parseInt(process.env.RATE_LIMIT_MAX || '50'),
    },

    // Model Options
    MODEL_OPTIONS: {
        temperature: parseFloat(process.env.MODEL_TEMPERATURE || '0.3'),
        num_predict: parseInt(process.env.MODEL_MAX_TOKENS || '1024'),
        num_ctx: parseInt(process.env.MODEL_CONTEXT || '8192'),
    },
};

// ============================================
// VALIDATION
// ============================================
export function validateConfig(): void {
    if (!config.OLLAMA_URL) {
        throw new Error('OLLAMA_URL is required');
    }
    if (!config.MODEL) {
        throw new Error('MODEL is required');
    }
    if (config.API_KEYS.length === 0) {
        throw new Error('At least one API key is required');
    }
}

// ============================================
// EXPORT HELPERS
// ============================================
export function getApiKey(index: number = 0): string {
    return config.API_KEYS[index]?.key || '';
}

export function isValidApiKey(key: string): boolean {
    return config.API_KEYS.some(k => k.key === key);
}

export function getApiKeyInfo(key: string): ApiKey | undefined {
    return config.API_KEYS.find(k => k.key === key);
}

export default config;