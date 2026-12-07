// Claude Certified Developer - Professional (CCDV-P). Official facts, areas and
// skill wording come from blueprint.json -> professional (guide v1.0, read
// 2026-12-07). This file adds plain area names and short study notes.
//
// Notes are engineering knowledge for operating Claude in production, written
// against the guide's skill text. A trailing [Certain] / [Likely] / [Guessing]
// marks a product-specific claim; the rest is general practice.
import raw from '../../blueprint.json';

export type ProSkill = { domain: number; name: string; guide: string; maps_to: string[] };
export type ProDomain = { n: number; name: string; weight: number };
type ProBlock = {
  code: string;
  guide_version: string;
  effective: string;
  format: {
    items: number;
    scored: number;
    unscored: number;
    minutes: number;
    cut: number;
    fee_usd: number;
    validity_months: number;
    prerequisites: string;
    assumed_knowledge: string;
  };
  audience: string;
  domains: ProDomain[];
  skills: ProSkill[];
};

export const PRO = (raw as unknown as { professional: ProBlock }).professional;

/** Plain names for the eight areas, in place of domain numbers. */
export const PRO_AREA: Record<number, { name: string; about: string }> = {
  1: { name: 'Agent architecture and orchestration', about: 'Multi-agent designs, agents that survive restarts, and keeping long runs inside their context and budget.' },
  2: { name: 'Production integration and retrieval', about: 'Retries and fallbacks that tell failures apart, throughput at volume, safe change rollout, and grounded retrieval.' },
  3: { name: 'Observability and monitoring', about: 'Traces, metrics and logs for Claude systems, SLOs and alerts, and finding patterns across thousands of traces.' },
  4: { name: 'Debugging and incident response', about: 'Finding where a complex failure starts, and running an incident from mitigation to postmortem.' },
  5: { name: 'Evaluation engineering', about: 'Eval suites that gate releases, judges you can trust, and measuring quality on live traffic.' },
  6: { name: 'Cost and latency at scale', about: 'Cost models, routing, caching and batch economics across a fleet, and hitting a latency target.' },
  7: { name: 'Guardrails and production security', about: 'Layered runtime controls, defending agents against untrusted input, and identity and audit at scale.' },
  8: { name: 'Running fleets of coding agents', about: 'Parallel coding agents, review that keeps up with them, unattended runs, and organisation-wide configuration.' },
};

/** Two to four short notes per skill: what to know beyond Foundations. */
export const PRO_NOTES: Record<string, string[]> = {
  'Multi-Agent Orchestration': [
    'A supervisor owns the plan and the final answer. Workers get a narrow brief and hand back a short result, not their whole transcript, so their tool output never floods the supervisor’s context.',
    'Run workers in parallel only when their tasks are independent, and give the fan-in a timeout and a merge rule so one slow or failed worker cannot stall the run.',
    'Check what crosses each handoff. A worker’s wrong answer becomes the supervisor’s fact unless the boundary validates it.',
    'Put human approval at irreversible steps, enforced by the harness rather than requested in a prompt.',
  ],
  'Durable Execution and State Management': [
    'Checkpoint after every completed step (messages, tool results, plan state) to durable storage, so a restart resumes instead of starting over.',
    'Make side-effecting tools idempotent, for example with an idempotency key, so replaying a step after a crash does not send the email twice.',
    'Keep long-term memory outside the context window and load only what the current step needs.',
    'Record the model version with each session. Resuming a long session on a new model version is a migration, so test it like one.',
  ],
  'Architecture Selection at Scale': [
    'Let production data decide. If traces show an agent takes the same path almost every time, that path can become a fixed workflow that is cheaper and easier to test. If a workflow keeps meeting cases it has no branch for, an agent step may earn its cost.',
    'Pick the harness on operational needs: who hosts the loop and the sandbox, where state lives, and what tracing and cost controls you get. The range runs from your own loop on the Messages API, to the Agent SDK, to Managed Agents, where Anthropic runs the loop and the sandbox [Certain].',
    'Standardise reusable pieces (prompts, Skills, tool wrappers) so teams stop rebuilding the same thing.',
  ],
  'Context and Memory Architecture': [
    'Give a long-running agent a context policy before it hits the limit. Compaction summarises older turns, context editing clears stale tool results or thinking, and a memory store keeps facts outside the window [Certain].',
    'The prompt cache matches on the prefix. Editing the system prompt mid-conversation invalidates everything after it, so add new operator instructions later in the conversation instead. Newer models accept a system message mid-conversation for exactly this [Certain].',
    'For large tool catalogs, defer loading most tool definitions and give the model a tool-search tool, so only the tools it needs enter the context [Certain].',
  ],
  'Reliability Engineering for Claude Services': [
    'Classify the failure before you retry. Rate limits and overloads (429, 529) get backoff with jitter. A max_tokens stop needs a bigger budget or a continuation, never a blind retry. A refusal stop goes to a safety path. A context-window stop needs trimming or compaction [Certain].',
    'A circuit breaker stops calling a failing dependency for a cool-down period. Graceful degradation serves something useful (a cached answer, a simpler model, a clear message) instead of an error.',
    'A fallback to another model, region or platform only works if it supports every feature the request uses. Cloud platforms can lag the first-party API on some features [Certain].',
  ],
  'Scale and Throughput Management': [
    'Find the binding constraint first: requests per minute, input tokens per minute, output tokens per minute, or the cost of doing the work in real time.',
    'Use bounded queues with backpressure. Near the limit, delay or shed low-priority work rather than letting retries pile onto a rate-limit storm.',
    'Isolate tenants with separate workspaces or keys and per-tenant quotas, so one tenant cannot starve the rest.',
    'Send work that can wait to the Batch API: half the price, results within 24 hours [Certain].',
  ],
  'Production MCP and Change Management': [
    'Remote MCP servers run over HTTP with OAuth-based authorization. Run them like any production service: deploy, monitor, version [Certain].',
    'Version tools and schemas like an API. Adding an optional field is safe. Renaming a tool or adding a required field breaks callers.',
    'Treat a model or prompt change as a release: version the prompt, test against known behaviour changes, roll out to a small slice, watch, then widen, with a one-step rollback.',
    'A gateway in front of all model traffic keeps configuration consistent across the first-party API and cloud platforms, and gives one place for routing, quotas and logging.',
  ],
  'Retrieval and Knowledge Grounding at Scale': [
    'Classic RAG retrieves once and answers: cheap and predictable. Agentic search lets the model run several searches with tools: better for multi-step questions, slower and costlier.',
    'Retrieval quality comes from chunking, embeddings, hybrid search (keyword plus vector) and a reranker over the top results.',
    'Ground the answer: cite sources (the API’s citations feature returns the exact cited text), let the model say the documents do not answer the question, and show a confidence signal [Certain].',
    'Diagnose by stage: the right passage was never retrieved, was retrieved but ranked too low, or was in context but ignored or contradicted.',
  ],
  'Telemetry and Instrumentation': [
    'One trace per request or agent run, with a span for every model call and every tool call. Record tokens, cache reads and writes, latency, stop reason and model version on each span.',
    'Watch cache_read_input_tokens. If it falls to zero, something in the cached prefix changed, such as a timestamp, the tool order or an edited system prompt [Certain].',
    'Under zero data retention or privacy rules, capture metadata (ids, token counts, hashes, redacted text) rather than raw prompts and outputs.',
    'The Claude SDKs and Claude Code can export OpenTelemetry data, so traces land in the backend you already run [Likely].',
  ],
  'Production Monitoring and Alerting': [
    'Useful SLIs: availability, latency (time to first token and total), error rate by class, and a quality SLI such as the eval pass rate on sampled traffic. Set SLOs and error budgets on top.',
    'Break tokens and cost down by tenant, feature and model. Alert on unusual usage, such as one tenant’s spend jumping tenfold.',
    'Expect drift after a model update even when your code did not change. Compare quality and behaviour before and after, by model version.',
  ],
  'Trace Analysis at Scale': [
    'Single traces show symptoms. Cohorts show causes: group failures by model version, prompt version, tool, tenant or input size and compare the rates.',
    'Sample with care: keep every error and a random slice of successes, so you can still estimate rates.',
    'Size the problem before fixing it. A rare failure that is expensive can matter more than a common, harmless one.',
  ],
  'Complex Failure Diagnosis': [
    'Find the origin before changing anything: the model’s output, the harness (loop, truncation, state handling), a tool (bad result, timeout, schema mismatch) or the data (stale or missing retrieval).',
    'Non-deterministic failures need repeated runs. Run the same input several times and measure the failure rate. One passing rerun proves nothing.',
    'Refusals are a failure class of their own, with their own stop reason and handling. Retrieval failures need the stage-by-stage diagnosis.',
  ],
  'Incident Response and Learning Loops': [
    'Order of work: triage the scope and impact, mitigate first (roll back the prompt or model version, shift traffic to a fallback, disable a tool), communicate, then fix the cause.',
    'Close the loop. Every incident becomes a regression eval, a new alert or dashboard panel, and a blameless postmortem with owners.',
  ],
  'Evaluation System Design': [
    'Golden sets check correctness. Regression suites built from past incidents stop old bugs coming back. Behavioural checks cover format, refusals and tool choice.',
    'Gate releases in CI: a prompt, model or agent change ships only if the suite meets written release criteria.',
    'Keep the suite honest. Watch for contamination (test cases leaking into prompts or examples), saturation (everything passes, so it no longer tells changes apart) and coverage gaps (real traffic drifting away from the set).',
    'For retrieval, measure whether the right context was found (precision and recall) and whether the answer stays within it (groundedness).',
  ],
  'LLM-as-Judge Engineering': [
    'Calibrate a judge against human labels before it gates anything, and keep measuring agreement, for example with Cohen’s kappa.',
    'Know the biases: position (favouring the first answer), length, and preference for its own style. For pairwise judging, swap the order and count only consistent verdicts.',
    'Write a specific rubric, and re-calibrate whenever the judge model changes.',
  ],
  'Online Quality Measurement': [
    'Sample live traffic for evaluation, A/B test changes on real users, and feed signals (thumbs, edits, escalations) back into the eval set.',
    'Match the metric to the task: field accuracy for extraction, rubric scores for generation, task success and step count for agents, groundedness for retrieval.',
  ],
  'Cost Architecture at Scale': [
    'Model cost from usage data: input, output, cache writes and cache reads per request, then per feature and tenant, then forecast.',
    'Route by difficulty: easy traffic to a small model, escalating on failure or low confidence. Measure first, because a stronger model at lower effort is sometimes cheaper per completed task [Likely].',
    'Caching cuts the cost of repeated prefixes, batch halves the cost of work that can wait, and per-tenant budgets must be enforced in code.',
  ],
  'Latency Engineering': [
    'Separate time to first token from total time. Streaming changes how soon the answer starts to appear, not how long it takes to finish.',
    'Cut real latency with prompt caching on long prompts, parallel calls for independent tools, a faster model, or lower effort, which means less thinking [Certain].',
  ],
  'Runtime Guardrail Systems': [
    'Layer controls to match the risk: input and output filters, PII redaction, hook-based policy checks, sandboxed tool and web access, and approval gates.',
    'Irreversible actions (payments, deletes, external sends) need deterministic enforcement outside the model: allowlists, approvals, permission rules.',
    'Tune each layer for false positives against false negatives. A filter that blocks too much gets switched off.',
  ],
  'Threat Defense and Adversarial Testing for Agentic Systems': [
    'The dangerous combination is private data, untrusted input and a way to send data out, all in one agent. Removing any one of the three breaks the exfiltration path.',
    'Threats include prompt injection, poisoned tools or tool descriptions, poisoned memory, and quiet exfiltration through links, images or tool arguments.',
    'Red-team on purpose, with planned attack scenarios. The guide names the OWASP Top 10 for LLM Applications and the NIST AI Risk Management Framework with its Generative AI Profile.',
    'Configure MCP securely: allowlist servers, pin versions, and give each server only the scopes it needs.',
  ],
  'Identity, Secrets, and Audit at Scale': [
    'Workload identity federation replaces long-lived API keys. The workload proves who it is with a short-lived token from your identity provider and exchanges it for access [Certain].',
    'Give each agent its own identity and least-privilege tool permissions, and audit-log security-relevant actions: who, what, which credential, which tool.',
  ],
  'Parallel Agent Orchestration for Engineering Work': [
    'Fan large changes out across agents working in isolated git worktrees, so they cannot overwrite each other.',
    'Split the work along boundaries that rarely touch the same files, and decide the merge order and conflict handling up front.',
    'Use fleet telemetry to spot failures that only show across many runs, such as one task type that always times out.',
  ],
  'Verification and AI Code Review Operations': [
    'When agents write code faster than people can review it, review becomes the bottleneck. Verification (tests, checks, AI review) has to scale with generation.',
    'Introduce AI review in shadow mode first: it comments but does not block. Measure its agreement with human reviewers, then let it gate merges.',
    'Decide which changes always need a person, for example security-sensitive code or data migrations.',
  ],
  'Unattended and Event-Driven Agent Operations': [
    'Run agents headless toward a goal, on a schedule, or in response to an event, such as the first response to a failed CI run.',
    'Unattended runs need checkpoints, a notification when they finish, and escalation to a person when they are stuck or about to do something risky.',
  ],
  'Organization-Wide Coding Agent Configuration': [
    'Managed settings set policy that users cannot override, such as permissions, allowed MCP servers, telemetry and model access [Certain].',
    'Route coding-agent traffic through a gateway for authentication, quotas and cost tracking.',
    'Share prompts, Skills and MCP servers through a reviewed catalog with a quality and safety bar, not by copying files around.',
  ],
};

/** Split a trailing confidence marker off a note so the page can style it. */
export function splitConf(note: string): { text: string; conf?: string } {
  const m = note.match(/^(.*?)\s*\[(Certain|Likely|Guessing)\]\.?$/);
  return m ? { text: m[1].replace(/\s+$/, '') + '.', conf: m[2] } : { text: note };
}
