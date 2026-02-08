export interface ApiKey {
    key: string;
    name: string;
    createdAt: string;
    expiresAt?: string;
    permissions?: string[];
}

export interface Config {
    PORT: number;
    OLLAMA_URL: string;
    MODEL: string;
    API_KEYS: ApiKey[];
    RATE_LIMIT: {
        windowMs: number;
        max: number;
    };
    MODEL_OPTIONS: {
        temperature: number;
        num_predict: number;
        num_ctx: number;
    };
}

export interface AgentConfig {
    id: string;
    name: string;
    description: string;
    version: string;
    keywords: string[];
    systemPrompt: string;
}

export interface PromptVersion {
    version: string;
    date: string;
    changes: string[];
    prompt: string;
}

export interface AnalysisRequest {
    type?: 'cypress' | 'playwright' | 'jest' | 'auto';
    prompt?: string;
    report?: any;
    failures?: TestFailure[];
    metadata?: AnalysisMetadata;
    stream?: boolean;
}

export interface AnalysisMetadata {
    buildId?: string;
    environment?: string;
    branch?: string;
    commit?: string;
    timestamp?: string;
}

export interface TestFailure {
    spec: string;
    error: string;
    file?: string;
    line?: number;
    stack?: string;
    duration?: number;
    status?: string;
}

export interface AnalysisResponse {
    success: boolean;
    agent: string;
    agentVersion: string;
    promptVersion: string;
    analysis: string;
    metadata?: AnalysisMetadata;
    generatedAt: string;
}

export interface OllamaResponse {
    model: string;
    response: string;
    done: boolean;
}

export interface OllamaTagsResponse {
    models?: { name: string }[];
}

export interface HealthResponse {
    status: 'ok' | 'error';
    model: string;
    agents: string[];
    promptVersions: Record<string, string>;
    availableModels?: string[];
}