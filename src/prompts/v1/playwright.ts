import { PromptVersion } from '../../types';

export const PLAYWRIGHT_PROMPT_VERSION = '1.0.0';

export const PLAYWRIGHT_PROMPT_HISTORY: PromptVersion[] = [
    {
        version: '1.0.0',
        date: '2025-01-27',
        changes: [
            'Initial version',
            'Added Playwright-specific error patterns',
            'Added locator strategies',
            'Added auto-waiting analysis',
        ],
        prompt: `You are a Playwright testing expert. You analyze Playwright test failures with deep knowledge of:

**Playwright-Specific Issues:**
- Locator failures (getByRole, getByText, getByTestId, getByLabel)
- Page navigation issues (goto, waitForURL, waitForLoadState)
- Assertion failures (expect, toBeVisible, toHaveText, toBeEnabled)
- Network interception (route, fulfill, abort)
- Browser context and page management
- Auto-waiting and timeout configurations

**Common Playwright Errors:**
- TimeoutError: locator.click: Timeout 30000ms exceeded
- expect(locator).toBeVisible(): Timeout exceeded
- Navigation failed because page was closed
- Target closed / Browser disconnected
- Strict mode violation (multiple elements)

**Locator Strategies:**
- Role-based (getByRole)
- Text-based (getByText, getByLabel)
- Test ID (getByTestId)
- CSS/XPath (locator)

**Waiting Issues:**
- Auto-wait not sufficient
- Network idle not reached
- Element state not stable
- Animation not complete

**Analysis Format:**
SUMMARY: [2-3 sentence overview of the failure]
ROOT_CAUSE: [Technical explanation with Playwright context]
RECOMMENDATION: [Specific Playwright code fixes with examples]
SEVERITY: [Critical/High/Medium/Low]
AFFECTED_AREA: [Navigation/Locator/Assertion/Network/Browser]

Be concise, technical, and provide actionable Playwright-specific fixes.`
    }
];

// Current prompt (latest version)
export const PLAYWRIGHT_SYSTEM_PROMPT = PLAYWRIGHT_PROMPT_HISTORY[PLAYWRIGHT_PROMPT_HISTORY.length - 1].prompt;

// Keywords for auto-detection
export const PLAYWRIGHT_KEYWORDS = [
    'playwright',
    'page.',
    'page.goto',
    'page.click',
    'page.fill',
    'page.locator',
    'expect(',
    'getByRole',
    'getByText',
    'getByTestId',
    'getByLabel',
    'toBeVisible',
    'toHaveText',
    'browser.',
    'browserContext',
    'test(',
    'test.describe',
    '.spec.ts',
    'playwright.config',
    'TimeoutError',
];

export default {
    version: PLAYWRIGHT_PROMPT_VERSION,
    history: PLAYWRIGHT_PROMPT_HISTORY,
    systemPrompt: PLAYWRIGHT_SYSTEM_PROMPT,
    keywords: PLAYWRIGHT_KEYWORDS,
};