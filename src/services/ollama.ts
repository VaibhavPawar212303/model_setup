import { Agent, fetch as undiciFetch } from 'undici';
import config from '../config';
import { OllamaResponse, OllamaTagsResponse } from '../types';

// ============================================
// FETCH AGENT (No Timeouts)
// ============================================
const fetchAgent = new Agent({
    headersTimeout: 0,
    bodyTimeout: 0,
    connectTimeout: 0,
    keepAliveTimeout: 600000,
});

// ============================================
// OLLAMA API FUNCTIONS
// ============================================

/**
 * Check Ollama connection and get available models
 */
export async function checkOllama(): Promise<OllamaTagsResponse> {
    const response = await undiciFetch(`${config.OLLAMA_URL}/api/tags`, {
        dispatcher: fetchAgent,
    });

    if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
    }

    return (await response.json()) as OllamaTagsResponse;
}

/**
 * Non-streaming model request
 */
export async function askModel(prompt: string, systemPrompt: string): Promise<string> {
    console.log(`[Ollama] Sending request to ${config.MODEL}...`);

    const response = await undiciFetch(`${config.OLLAMA_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: config.MODEL,
            prompt,
            system: systemPrompt,
            stream: false,
            options: config.MODEL_OPTIONS,
        }),
        dispatcher: fetchAgent,
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama error: ${response.status} - ${errorText}`);
    }

    const data = (await response.json()) as OllamaResponse;
    console.log('[Ollama] Response received');
    return data.response;
}

/**
 * Streaming model request with heartbeat
 */
export async function askModelStream(
    prompt: string,
    systemPrompt: string,
    res: any,
    onToken?: (token: string) => void
): Promise<void> {
    console.log(`[Ollama] Starting stream from ${config.MODEL}...`);

    // Heartbeat to keep connection alive
    let heartbeatCount = 0;
    const heartbeat = setInterval(() => {
        try {
            heartbeatCount++;
            res.write(`data: ${JSON.stringify({ heartbeat: heartbeatCount })}\n\n`);
            console.log(`[Heartbeat] #${heartbeatCount}`);
        } catch (e) {
            clearInterval(heartbeat);
        }
    }, 5000);

    // Send initial status
    res.write(`data: ${JSON.stringify({ status: 'processing', model: config.MODEL })}\n\n`);

    try {
        const response = await undiciFetch(`${config.OLLAMA_URL}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: config.MODEL,
                prompt,
                system: systemPrompt,
                stream: true,
                options: config.MODEL_OPTIONS,
            }),
            dispatcher: fetchAgent,
        });

        clearInterval(heartbeat);

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Ollama error: ${response.status} - ${errorText}`);
        }

        if (!response.body) {
            throw new Error('No response body');
        }

        res.write(`data: ${JSON.stringify({ status: 'streaming' })}\n\n`);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n').filter((line) => line.trim());

                for (const line of lines) {
                    try {
                        const json = JSON.parse(line) as OllamaResponse;
                        if (json.response) {
                            res.write(`data: ${JSON.stringify({ token: json.response })}\n\n`);
                            onToken?.(json.response);
                        }
                        if (json.done) {
                            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
                        }
                    } catch (e) {
                        // Skip invalid JSON lines
                    }
                }
            }
        } finally {
            reader.releaseLock();
        }

        console.log('[Ollama] Stream complete');
    } catch (error) {
        clearInterval(heartbeat);
        throw error;
    }
}

/**
 * Check if model is available
 */
export async function isModelAvailable(modelName?: string): Promise<boolean> {
    try {
        const data = await checkOllama();
        const targetModel = modelName || config.MODEL;
        return data.models?.some((m) => m.name.includes(targetModel.split(':')[0])) || false;
    } catch {
        return false;
    }
}

export default {
    checkOllama,
    askModel,
    askModelStream,
    isModelAvailable,
};