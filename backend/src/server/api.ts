import express from 'express';
import { logger } from '../core/logger.js';
import { broadcast } from './events.js';
import type { FixPlan } from '../planner/fixPlanner.js';
import type { JiraIssue } from '../jira/types.js';

const app = express();
app.use(express.json());
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// In-memory state shared with the rest of the backend
let _bugs: JiraIssue[] = [];
let _plans: FixPlan[] = [];

// Pending approvals: issueKey → { resolve, reject }
const _pendingApprovals = new Map<string, { resolve: (approved: boolean) => void }>();

export function setBugs(bugs: JiraIssue[]): void { _bugs = bugs; }
export function addPlan(plan: FixPlan): void { _plans.push(plan); }

export function waitForApproval(issueKey: string): Promise<boolean> {
  return new Promise((resolve) => {
    _pendingApprovals.set(issueKey, { resolve });
    // Auto-reject after 5 minutes
    setTimeout(() => {
      if (_pendingApprovals.has(issueKey)) {
        _pendingApprovals.delete(issueKey);
        logger.warn(`Approval timeout for ${issueKey} — auto-rejected`);
        resolve(false);
      }
    }, 5 * 60 * 1000);
  });
}

// Claude API status — checked once and cached
let _claudeStatus: 'connected' | 'disconnected' | 'checking' = 'checking';

async function checkClaudeStatus(): Promise<void> {
  try {
    const { getConfig } = await import('../core/config.js');
    const { ANTHROPIC_API_KEY } = getConfig();
    if (!ANTHROPIC_API_KEY || ANTHROPIC_API_KEY.includes('dry-run')) {
      _claudeStatus = 'disconnected';
      return;
    }
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
    await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'ping' }],
    });
    _claudeStatus = 'connected';
  } catch {
    _claudeStatus = 'disconnected';
  }
}

// Check on startup (non-blocking)
checkClaudeStatus();

// Routes
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/claude-status', (_req, res) => res.json({ status: _claudeStatus }));

// Dev helper: POST any VyomEvent → broadcasts to all dashboard clients
app.post('/inject', (req, res) => {
  broadcast(req.body);
  res.json({ ok: true });
});

app.get('/bugs', (_req, res) => res.json({ bugs: _bugs }));

app.get('/plans', (_req, res) => res.json({ plans: _plans }));

app.post('/approve', (req, res) => {
  const { issueKey } = req.body as { issueKey: string };
  const pending = _pendingApprovals.get(issueKey);
  if (!pending) {
    res.status(404).json({ error: 'No pending approval for this issue' });
    return;
  }
  _pendingApprovals.delete(issueKey);
  pending.resolve(true);
  logger.success(`Dashboard approved fix for ${issueKey}`);
  res.json({ ok: true });
});

app.post('/reject', (req, res) => {
  const { issueKey } = req.body as { issueKey: string };
  const pending = _pendingApprovals.get(issueKey);
  if (!pending) {
    res.status(404).json({ error: 'No pending approval for this issue' });
    return;
  }
  _pendingApprovals.delete(issueKey);
  pending.resolve(false);
  logger.info(`Dashboard rejected fix for ${issueKey}`);
  res.json({ ok: true });
});

export function startApiServer(port: number): void {
  app.listen(port, () => {
    logger.success(`API server running on http://localhost:${port}`);
  });
}
