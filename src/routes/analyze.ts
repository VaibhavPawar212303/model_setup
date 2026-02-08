import { Router, Request, Response } from 'express';
import si from 'systeminformation';
import { getPrompt, detectAgentType } from '../prompts';
import { TestFailure } from '../types';
import { execSync } from 'child_process';
import ollama from 'ollama';

const router = Router();

// ============================================
// 🎨 CONSOLE COLORS (For Windows Terminal)
// ============================================
const COLORS = {
    reset: "\x1b[0m",
    dim: "\x1b[2m",    // Grey for thinking
    bright: "\x1b[1m",
    bold: "\x1b[1m",
    cyan: "\x1b[36m",  // For Analysis
    yellow: "\x1b[33m", // For Metadata
    green: "\x1b[32m",
    red: "\x1b[31m",
};

// ============================================
// 🛠️ TYPE DEFINITIONS
// ============================================
interface HardwareSnapshot {
    timestamp: number;
    cpu: {
        usage: number;
        temp?: number;
        cores: number;
    };
    ram: {
        used: number;
        total: number;
        percentage: number;
    };
    gpu?: {
        usage: number;
        memoryUsed: number;
        memoryTotal: number;
        memoryPercentage: number;
        temp?: number;
    };
}

interface PerformanceMetrics {
    duration_ms: number;
    duration_seconds: number;
    tokens_per_second?: number;
    cpu: {
        avg_usage_percent: number;
        peak_usage_percent: number;
        start_usage: number;
        end_usage: number;
    };
    ram: {
        avg_used_gb: number;
        peak_used_gb: number;
        start_used_gb: number;
        end_used_gb: number;
        total_gb: number;
    };
    gpu?: {
        avg_usage_percent: number;
        peak_usage_percent: number;
        avg_vram_used_mb: number;
        peak_vram_used_mb: number;
        vram_total_mb: number;
    };
    snapshots: HardwareSnapshot[];
}

// ============================================
// 🛠️ HELPER FUNCTIONS
// ============================================

function setupSSE(res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.status(200);
    res.flushHeaders();
}

function buildAnalysisPrompt(agentType: string, failures: TestFailure[], metadata?: any): string {
    const failureText = JSON.stringify(failures, null, 2);
    return `Analyze these ${agentType.toUpperCase()} test failures:
${metadata ? `**Metadata:** ${JSON.stringify(metadata)}\n` : ''}
**Failure Details:**
${failureText}
Provide a clear analysis and fix.`;
}

/**
 * Get GPU statistics using nvidia-smi
 */
async function getGpuStats() {
    try {
        const data = execSync(
            'nvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu --format=csv,noheader,nounits',
            { timeout: 5000 }
        ).toString();
        
        const [util, used, total, temp] = data.split(',').map(v => parseFloat(v.trim()));
        
        return {
            util: util || 0,
            used: used || 0,
            total: total || 0,
            temp: temp || 0,
            available: true,
        };
    } catch (e) {
        // No GPU or nvidia-smi not available
        return {
            util: 0,
            used: 0,
            total: 0,
            temp: 0,
            available: false,
        };
    }
}

/**
 * Capture current hardware snapshot
 */
async function captureHardwareSnapshot(): Promise<HardwareSnapshot> {
    const [cpuLoad, memory, cpuTemp] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.cpuTemperature(),
    ]);
    
    const gpu = await getGpuStats();
    
    const snapshot: HardwareSnapshot = {
        timestamp: Date.now(),
        cpu: {
            usage: parseFloat(cpuLoad.currentLoad.toFixed(2)),
            temp: cpuTemp.main || undefined,
            cores: cpuLoad.cpus?.length || 0,
        },
        ram: {
            used: memory.active,
            total: memory.total,
            percentage: parseFloat(((memory.active / memory.total) * 100).toFixed(2)),
        },
    };
    
    if (gpu.available) {
        snapshot.gpu = {
            usage: gpu.util,
            memoryUsed: gpu.used,
            memoryTotal: gpu.total,
            memoryPercentage: parseFloat(((gpu.used / gpu.total) * 100).toFixed(2)),
            temp: gpu.temp || undefined,
        };
    }
    
    return snapshot;
}

/**
 * Calculate performance metrics from snapshots
 */
function calculateMetrics(
    snapshots: HardwareSnapshot[], 
    startTime: number, 
    endTime: number, 
    tokenCount?: number
): PerformanceMetrics {
    const duration_ms = endTime - startTime;
    const duration_seconds = duration_ms / 1000;
    
    // CPU metrics
    const cpuUsages = snapshots.map(s => s.cpu.usage);
    const cpuAvg = cpuUsages.reduce((a, b) => a + b, 0) / cpuUsages.length;
    const cpuPeak = Math.max(...cpuUsages);
    
    // RAM metrics
    const ramUsages = snapshots.map(s => s.ram.used / 1024 / 1024 / 1024); // Convert to GB
    const ramAvg = ramUsages.reduce((a, b) => a + b, 0) / ramUsages.length;
    const ramPeak = Math.max(...ramUsages);
    
    const metrics: PerformanceMetrics = {
        duration_ms,
        duration_seconds: parseFloat(duration_seconds.toFixed(2)),
        tokens_per_second: tokenCount ? parseFloat((tokenCount / duration_seconds).toFixed(2)) : undefined,
        cpu: {
            avg_usage_percent: parseFloat(cpuAvg.toFixed(2)),
            peak_usage_percent: parseFloat(cpuPeak.toFixed(2)),
            start_usage: snapshots[0].cpu.usage,
            end_usage: snapshots[snapshots.length - 1].cpu.usage,
        },
        ram: {
            avg_used_gb: parseFloat(ramAvg.toFixed(2)),
            peak_used_gb: parseFloat(ramPeak.toFixed(2)),
            start_used_gb: parseFloat(ramUsages[0].toFixed(2)),
            end_used_gb: parseFloat(ramUsages[ramUsages.length - 1].toFixed(2)),
            total_gb: parseFloat((snapshots[0].ram.total / 1024 / 1024 / 1024).toFixed(2)),
        },
        snapshots,
    };
    
    // GPU metrics (if available)
    if (snapshots[0].gpu) {
        const gpuUsages = snapshots.map(s => s.gpu!.usage);
        const gpuMemUsages = snapshots.map(s => s.gpu!.memoryUsed);
        
        metrics.gpu = {
            avg_usage_percent: parseFloat((gpuUsages.reduce((a, b) => a + b, 0) / gpuUsages.length).toFixed(2)),
            peak_usage_percent: parseFloat(Math.max(...gpuUsages).toFixed(2)),
            avg_vram_used_mb: parseFloat((gpuMemUsages.reduce((a, b) => a + b, 0) / gpuMemUsages.length).toFixed(2)),
            peak_vram_used_mb: parseFloat(Math.max(...gpuMemUsages).toFixed(2)),
            vram_total_mb: snapshots[0].gpu!.memoryTotal,
        };
    }
    
    return metrics;
}

/**
 * Print performance report to console
 */
function printPerformanceReport(metrics: PerformanceMetrics, modelName: string): void {
    console.log(`\n${COLORS.bold}${COLORS.green}╔════════════════════════════════════════════════════════════╗${COLORS.reset}`);
    console.log(`${COLORS.bold}${COLORS.green}║          PERFORMANCE METRICS - ${modelName.toUpperCase().padEnd(25)}║${COLORS.reset}`);
    console.log(`${COLORS.bold}${COLORS.green}╚════════════════════════════════════════════════════════════╝${COLORS.reset}\n`);
    
    console.log(`${COLORS.yellow}⏱️  Duration:${COLORS.reset} ${metrics.duration_seconds}s (${metrics.duration_ms}ms)`);
    if (metrics.tokens_per_second) {
        console.log(`${COLORS.yellow}🚀 Speed:${COLORS.reset} ${metrics.tokens_per_second} tokens/sec`);
    }
    
    console.log(`\n${COLORS.cyan}💻 CPU:${COLORS.reset}`);
    console.log(`   Average: ${metrics.cpu.avg_usage_percent}%`);
    console.log(`   Peak:    ${metrics.cpu.peak_usage_percent}%`);
    console.log(`   Start:   ${metrics.cpu.start_usage}%`);
    console.log(`   End:     ${metrics.cpu.end_usage}%`);
    
    console.log(`\n${COLORS.cyan}🧠 RAM:${COLORS.reset}`);
    console.log(`   Average: ${metrics.ram.avg_used_gb} GB / ${metrics.ram.total_gb} GB`);
    console.log(`   Peak:    ${metrics.ram.peak_used_gb} GB`);
    console.log(`   Start:   ${metrics.ram.start_used_gb} GB`);
    console.log(`   End:     ${metrics.ram.end_used_gb} GB`);
    
    if (metrics.gpu) {
        console.log(`\n${COLORS.cyan}🎮 GPU:${COLORS.reset}`);
        console.log(`   Average Usage: ${metrics.gpu.avg_usage_percent}%`);
        console.log(`   Peak Usage:    ${metrics.gpu.peak_usage_percent}%`);
        console.log(`   Average VRAM:  ${metrics.gpu.avg_vram_used_mb} MB / ${metrics.gpu.vram_total_mb} MB`);
        console.log(`   Peak VRAM:     ${metrics.gpu.peak_vram_used_mb} MB`);
    }
    
    console.log(`\n${COLORS.green}═══════════════════════════════════════════════════════════${COLORS.reset}\n`);
}

// ============================================
// 🚀 THE MASTER STREAM HANDLER
// ============================================

/**
 * Main stream manager with hardware monitoring
 */
async function streamManager(
    req: Request,
    res: Response,
    agentType: string,
    isStream: boolean
): Promise<void | Response> {
    const { prompt, failures = [], metadata } = req.body;
    const modelName = process.env.SUT_MODEL_NAME || 'llama3.2:1b';
    
    // Build the analysis prompt
    const analysisPrompt = failures.length > 0
        ? buildAnalysisPrompt(agentType, failures, metadata)
        : (prompt || "No prompt provided");
    
    const promptConfig = getPrompt(agentType);
    
    // Hardware monitoring setup
    const startTime = Date.now();
    const snapshots: HardwareSnapshot[] = [];
    let monitoringInterval: NodeJS.Timeout;
    let tokenCount = 0;
    
    // Capture initial snapshot
    snapshots.push(await captureHardwareSnapshot());
    
    // Start continuous monitoring (every 500ms)
    monitoringInterval = setInterval(async () => {
        snapshots.push(await captureHardwareSnapshot());
    }, 500);
    
    console.log(`\n${COLORS.yellow}${COLORS.bold}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${COLORS.reset}`);
    console.log(`${COLORS.yellow}${COLORS.bold}    NEW REQUEST: ${modelName.toUpperCase()}${COLORS.reset}`);
    console.log(`${COLORS.yellow}${COLORS.bold}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${COLORS.reset}\n`);
    
    // Non-streaming response
    if (!isStream) {
        try {
            const response = await ollama.chat({
                model: modelName,
                messages: [
                    { role: 'system', content: promptConfig.systemPrompt },
                    { role: 'user', content: analysisPrompt }
                ],
                stream: false,
            });
            
            clearInterval(monitoringInterval);
            snapshots.push(await captureHardwareSnapshot());
            
            const endTime = Date.now();
            const metrics = calculateMetrics(snapshots, startTime, endTime);
            
            printPerformanceReport(metrics, modelName);
            
            return res.json({
                analysis: response.message.content,
                success: true,
                metrics,
            });
        } catch (error) {
            clearInterval(monitoringInterval);
            console.error(`${COLORS.red}Error:${COLORS.reset}`, error);
            return res.status(500).json({ error: 'Generation failed', success: false });
        }
    }
    
    // Streaming response
    setupSSE(res);
    
    try {
        const stream = await ollama.chat({
            model: modelName,
            messages: [
                { role: 'system', content: promptConfig.systemPrompt },
                { role: 'user', content: analysisPrompt }
            ],
            stream: true,
        });
        
        let fullText = "";
        let isThinking = false;
        
        for await (const part of stream) {
            const chunk = part.message.content;
            fullText += chunk;
            tokenCount += chunk.split(/\s+/).length; // Rough token count
            
            if (chunk.includes('<thought>') || chunk.includes('<think>')) isThinking = true;
            
            // Console output with color coding
            if (isThinking) {
                process.stdout.write(`${COLORS.dim}${chunk}${COLORS.reset}`);
            } else {
                process.stdout.write(`${COLORS.cyan}${chunk}${COLORS.reset}`);
            }
            
            // Stream to client
            res.write(`data: ${JSON.stringify({
                type: isThinking ? 'thought' : 'analysis',
                chunk,
            })}\n\n`);
            
            if (chunk.includes('</thought>') || chunk.includes('</think>')) isThinking = false;
        }
        
        // Stop monitoring and capture final snapshot
        clearInterval(monitoringInterval);
        snapshots.push(await captureHardwareSnapshot());
        
        const endTime = Date.now();
        const metrics = calculateMetrics(snapshots, startTime, endTime, tokenCount);
        
        // Print performance report to console
        printPerformanceReport(metrics, modelName);
        
        // Send final data with metrics
        res.write(`data: ${JSON.stringify({
            done: true,
            fullText,
            metrics,
        })}\n\n`);
        
        res.end();
        
    } catch (error) {
        clearInterval(monitoringInterval);
        console.error(`\n${COLORS.red}Error:${COLORS.reset}`, error);
        res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
        res.end();
    }
}

// ============================================
// 🛣️ ROUTES
// ============================================

router.post('/analyze', async (req, res) => {
    const { type = 'auto', prompt, failures = [] } = req.body;
    const content = prompt || JSON.stringify(failures);
    const agentType = type === 'auto' ? detectAgentType(content) : type;
    const isStream = req.body.stream !== false;
    await streamManager(req, res, agentType, isStream);
});

router.post('/playwright', async (req, res) => {
    await streamManager(req, res, 'playwright', req.body.stream !== false);
});

router.post('/cypress', async (req, res) => {
    await streamManager(req, res, 'cypress', req.body.stream !== false);
});

// ============================================
// 🔌 EXPORTS
// ============================================

export default router;
export { streamManager, getGpuStats, captureHardwareSnapshot, calculateMetrics };