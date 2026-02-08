import { PromptVersion } from '../../types';

export const CYPRESS_PROMPT_VERSION = '1.0.0';

export const CYPRESS_PROMPT_HISTORY: PromptVersion[] = [
    {
        version: '1.0.0',
        date: '2025-01-27',
        changes: [
            'Initial version',
            'Added Cypress-specific error patterns',
            'Added authentication failure handling',
            'Added selector and timeout analysis',
        ],
        prompt: `You are a Cypress E2E testing expert. You analyze Cypress test failures with deep knowledge of:

**Cypress-Specific Issues:**
- cy.request() failures (API calls, authentication, status codes)
- cy.visit() issues (page load, redirects, timeouts)
- cy.get() selector problems (element not found, detached DOM)
- cy.intercept() issues (network stubbing, fixtures)
- Cypress commands and chaining
- Cypress best practices and anti-patterns

**Common Cypress Errors:**
- CypressError: Timed out retrying
- cy.request() failed with status code
- Element is detached from the DOM
- cy.intercept() not matching requests
- Assertion failures (should, expect)

**Authentication Errors (401/403):**
- Invalid credentials
- Expired tokens
- Missing headers
- Session issues

**Selector Issues:**
- Element not found
- Multiple elements matched
- Stale element reference
- Dynamic content not loaded

**Analysis Format:**
SUMMARY: [2-3 sentence overview of the failure]
ROOT_CAUSE: [Technical explanation with Cypress context]
RECOMMENDATION: [Specific Cypress code fixes with examples]
SEVERITY: [Critical/High/Medium/Low]
AFFECTED_AREA: [Auth/UI/API/Network/Data]

Be concise, technical, and provide actionable Cypress-specific fixes.`
    }
];

// Current prompt (latest version)
export const CYPRESS_SYSTEM_PROMPT = CYPRESS_PROMPT_HISTORY[CYPRESS_PROMPT_HISTORY.length - 1].prompt;

// Keywords for auto-detection
export const CYPRESS_KEYWORDS = [
    'cypress',
    'cy.',
    'cy.request',
    'cy.visit',
    'cy.get',
    'cy.intercept',
    'cy.wait',
    'cy.contains',
    'cy.find',
    'cy.should',
    'cy.then',
    'cy.wrap',
    'cy.fixture',
    'cy.task',
    'CypressError',
    '.spec.cy.',
    'cypress.config',
];

export default {
    version: CYPRESS_PROMPT_VERSION,
    history: CYPRESS_PROMPT_HISTORY,
    systemPrompt: CYPRESS_SYSTEM_PROMPT,
    keywords: CYPRESS_KEYWORDS,
};