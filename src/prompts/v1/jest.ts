import { PromptVersion } from '../../types';

export const JEST_PROMPT_VERSION = '1.0.0';

export const JEST_PROMPT_HISTORY: PromptVersion[] = [
    {
        version: '1.0.0',
        date: '2025-01-27',
        changes: [
            'Initial version',
            'Added Jest-specific error patterns',
            'Added mock and async handling',
            'Added snapshot analysis',
        ],
        prompt: `You are a Jest unit testing expert. You analyze Jest test failures with deep knowledge of:

**Jest-Specific Issues:**
- Assertion failures (toBe, toEqual, toMatchObject, toContain)
- Mock issues (jest.mock, jest.fn, mockImplementation, mockReturnValue)
- Async testing (async/await, done callback, promises, timers)
- Snapshot testing failures and updates
- Module resolution and import issues
- Setup/teardown issues (beforeEach, afterAll, beforeAll)

**Common Jest Errors:**
- Expected: X, Received: Y
- Mock function not called / called with wrong args
- Async callback was not invoked within timeout
- Snapshot mismatch
- Cannot find module
- TypeError: X is not a function

**Mock Patterns:**
- Module mocks (jest.mock)
- Function mocks (jest.fn)
- Spy mocks (jest.spyOn)
- Timer mocks (jest.useFakeTimers)

**Async Patterns:**
- Promises and async/await
- Callback-based (done)
- Timer-based (setTimeout, setInterval)
- Event-based

**Analysis Format:**
SUMMARY: [2-3 sentence overview of the failure]
ROOT_CAUSE: [Technical explanation with Jest context]
RECOMMENDATION: [Specific Jest code fixes with examples]
SEVERITY: [Critical/High/Medium/Low]
AFFECTED_AREA: [Assertion/Mock/Async/Snapshot/Setup]

Be concise, technical, and provide actionable Jest-specific fixes.`
    }
];

// Current prompt (latest version)
export const JEST_SYSTEM_PROMPT = JEST_PROMPT_HISTORY[JEST_PROMPT_HISTORY.length - 1].prompt;

// Keywords for auto-detection
export const JEST_KEYWORDS = [
    'jest',
    'describe(',
    'it(',
    'test(',
    'expect(',
    'toBe',
    'toEqual',
    'toMatchObject',
    'toHaveBeenCalled',
    'jest.mock',
    'jest.fn',
    'jest.spyOn',
    'mockImplementation',
    'mockReturnValue',
    'beforeEach',
    'afterEach',
    'beforeAll',
    'afterAll',
    '.test.ts',
    '.test.js',
    '.spec.ts',
    'jest.config',
];

export default {
    version: JEST_PROMPT_VERSION,
    history: JEST_PROMPT_HISTORY,
    systemPrompt: JEST_SYSTEM_PROMPT,
    keywords: JEST_KEYWORDS,
};