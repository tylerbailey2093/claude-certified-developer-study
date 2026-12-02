// The course: all 25 exam topics as lessons, in an order where each one
// builds on the ones before it. Start with how Claude works, then calling it
// from code, then prompting, tools, agents, Claude Code, application design,
// and finally security. The blurbs are plain-language one-liners for the
// outline; the lesson pages carry the depth.

export type Lesson = { id: string; blurb: string };
export type Module = { id: string; title: string; why: string; lessons: Lesson[] };

export const START_HERE = [
  { href: 'guide/', title: 'About the exam', blurb: 'Format, scoring, booking, exam-day rules and renewal.' },
  { href: 'exam-update/', title: 'What changes on December 7', blurb: 'The new 70-question format and where the weight moved.' },
  { href: 'strategy/', title: 'How to study and pace yourself', blurb: 'How questions are built and how to manage the clock.' },
];

export const COURSE: Module[] = [
  {
    id: 'how-claude-works',
    title: 'How Claude works',
    why: 'The vocabulary every later lesson uses: tokens, context, thinking and model choice.',
    lessons: [
      { id: 'llm-fundamentals', blurb: 'Tokens, the context window, sampling, and how thinking and effort change answers.' },
      { id: 'model-selection-and-tradeoffs', blurb: 'Choosing between Haiku, Sonnet and Opus on quality, speed and cost.' },
    ],
  },
  {
    id: 'calling-claude',
    title: 'Calling Claude from code',
    why: 'How an application actually talks to Claude, and what to do when calls fail.',
    lessons: [
      { id: 'technical-fundamentals', blurb: 'How the SDKs wrap the REST API, plus streaming and connection basics.' },
      { id: 'claude-api-mechanics', blurb: 'Messages, tools, streaming, images, caching and the Batch API.' },
      { id: 'cost-and-token-management', blurb: 'Where the money goes, and how caching and batching cut the bill.' },
      { id: 'debugging-and-error-handling', blurb: 'Reading errors and traces, and fixing the cause instead of the symptom.' },
    ],
  },
  {
    id: 'prompts-and-context',
    title: 'Prompts, context and output',
    why: 'Getting the answer you want, keeping long sessions on track, and trusting the output.',
    lessons: [
      { id: 'prompt-engineering', blurb: 'Clear instructions, examples, structure, and revising a prompt that misses.' },
      { id: 'context-engineering', blurb: 'What to put in the context window, and how to keep long sessions lean.' },
      { id: 'output-handling', blurb: 'Structured output, validation and safe parsing of what comes back.' },
    ],
  },
  {
    id: 'tools-and-mcp',
    title: 'Tools and MCP',
    why: 'Letting Claude take actions, and picking the right way to add a capability.',
    lessons: [
      { id: 'tool-implementation', blurb: 'Designing a tool Claude calls correctly, with useful results and errors.' },
      { id: 'mcp-server-development', blurb: 'Building and connecting an MCP server: tools, resources, prompts, transports.' },
      { id: 'agentic-customization', blurb: 'Built-in tools, custom tools, Skills and MCP: which fits which job.' },
    ],
  },
  {
    id: 'agents',
    title: 'Agents',
    why: 'When to let Claude decide the steps, and how to build that safely.',
    lessons: [
      { id: 'agent-architecture', blurb: 'Workflow or agent? Orchestrators, subagents and where they run.' },
      { id: 'agent-patterns-and-frameworks', blurb: 'Loop termination, memory, subagent isolation and other patterns.' },
      { id: 'agent-construction-with-claude', blurb: 'Building agents with the Claude Agent SDK and your own harness.' },
    ],
  },
  {
    id: 'claude-code',
    title: 'Claude Code',
    why: 'Running and configuring Claude Code, and making required steps always happen.',
    lessons: [
      { id: 'claude-code-operation', blurb: 'Sessions, CLAUDE.md, permission modes, headless use and commands.' },
      { id: 'configuration-management', blurb: 'settings.json, model pinning, prompt versioning and CI.' },
      { id: 'claude-hooks', blurb: 'Hooks: code that runs every time, so a rule is enforced, not requested.' },
    ],
  },
  {
    id: 'designing-apps',
    title: 'Designing and shipping applications',
    why: 'Turning requirements into a design that behaves as intended, and shipping it well.',
    lessons: [
      { id: 'claude-application-design', blurb: 'How Claude reads instructions on each surface, schemas and session hygiene.' },
      { id: 'understanding-requirements', blurb: 'Turning business needs into functional and infrastructure requirements.' },
      { id: 'software-engineering-foundations', blurb: 'REST, version control, async code, code review and refactoring.' },
      { id: 'systems-life-cycle', blurb: 'Delivery life cycles from Waterfall to DevOps, releases and operations.' },
    ],
  },
  {
    id: 'security',
    title: 'Security and safety',
    why: 'Keeping agents safe with untrusted input, and handling keys correctly.',
    lessons: [
      { id: 'ai-application-security', blurb: 'Prompt injection and jailbreaks, and the defences that actually hold.' },
      { id: 'guardrails-and-safe-deployment', blurb: 'Layered guardrails, least privilege and safe rollout.' },
      { id: 'identity-secrets-and-key-management', blurb: 'API keys, workspaces, rotation and keeping secrets out of reach.' },
    ],
  },
];

/** Lessons in course order, each with its module and 1-based number. */
export const LESSONS = COURSE.flatMap((m, mi) => m.lessons.map((l) => ({ ...l, module: m, moduleNumber: mi + 1 }))).map(
  (l, i) => ({ ...l, number: i + 1 })
);
export const LESSON_BY_ID = new Map(LESSONS.map((l) => [l.id, l]));
export const LESSON_COUNT = LESSONS.length;
