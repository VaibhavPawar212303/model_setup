import cypressPrompts from './v1/cypress';
import playwrightPrompts from './v1/playwright';
import jestPrompts from './v1/jest';
import { PromptVersion } from '../types';

// ============================================
// GENERAL/FALLBACK PROMPT
// ============================================
const GENERAL_PROMPT_VERSION = '1.0.0';

const GENERAL_SYSTEM_PROMPT = `You are a software testing expert. You analyze test failures across different frameworks and provide actionable insights.

**Analysis Format:**
SUMMARY: [2-3 sentence overview]
ROOT_CAUSE: [Technical explanation]
RECOMMENDATION: [Actionable fixes]
SEVERITY: [Critical/High/Medium/Low]

Be concise and provide actionable fixes.`;

// ============================================
// PROMPT REGISTRY
// ============================================
export interface PromptConfig {
    id: string;
    name: string;
    version: string;
    systemPrompt: string;
    keywords: string[];
    history: PromptVersion[];
}

export const prompts: Record<string, PromptConfig> = {
    cypress: {
        id: 'cypress',
        name: 'Cypress Agent',
        version: cypressPrompts.version,
        systemPrompt: cypressPrompts.systemPrompt,
        keywords: cypressPrompts.keywords,
        history: cypressPrompts.history,
    },
    playwright: {
        id: 'playwright',
        name: 'Playwright Agent',
        version: playwrightPrompts.version,
        systemPrompt: playwrightPrompts.systemPrompt,
        keywords: playwrightPrompts.keywords,
        history: playwrightPrompts.history,
    },
    jest: {
        id: 'jest',
        name: 'Jest Agent',
        version: jestPrompts.version,
        systemPrompt: jestPrompts.systemPrompt,
        keywords: jestPrompts.keywords,
        history: jestPrompts.history,
    },
    general: {
        id: 'general',
        name: 'General Agent',
        version: GENERAL_PROMPT_VERSION,
        systemPrompt: GENERAL_SYSTEM_PROMPT,
        keywords: [],
        history: [{
            version: GENERAL_PROMPT_VERSION,
            date: '2025-01-27',
            changes: ['Initial version'],
            prompt: GENERAL_SYSTEM_PROMPT,
        }],
    },
};

// ============================================
// PROMPT HELPERS
// ============================================

/**
 * Get prompt config by agent type
 */
export function getPrompt(agentType: string): PromptConfig {
    return prompts[agentType] || prompts.general;
}

/**
 * Get all prompt versions
 */
export function getAllPromptVersions(): Record<string, string> {
    const versions: Record<string, string> = {};
    for (const [key, config] of Object.entries(prompts)) {
        versions[key] = config.version;
    }
    return versions;
}

/**
 * Get prompt history for an agent
 */
export function getPromptHistory(agentType: string): PromptVersion[] {
    return prompts[agentType]?.history || [];
}

/**
 * Get specific version of prompt
 */
export function getPromptByVersion(agentType: string, version: string): PromptVersion | undefined {
    const config = prompts[agentType];
    if (!config) return undefined;
    return config.history.find(h => h.version === version);
}

/**
 * Detect agent type from content
 */
export function detectAgentType(content: string): string {
    const lowerContent = content.toLowerCase();
    
    for (const [agentType, config] of Object.entries(prompts)) {
        if (agentType === 'general') continue;
        for (const keyword of config.keywords) {
            if (lowerContent.includes(keyword.toLowerCase())) {
                return agentType;
            }
        }
    }
    return 'general';
}

/**
 * List all available agents
 */
export function listAgents(): Array<{ id: string; name: string; version: string }> {
    return Object.entries(prompts).map(([id, config]) => ({
        id,
        name: config.name,
        version: config.version,
    }));
}

export default prompts;