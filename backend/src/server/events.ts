import { WebSocketServer, WebSocket } from 'ws';
import { logger } from '../core/logger.js';
import type { JiraIssue } from '../jira/types.js';
import type { FixPlan } from '../planner/fixPlanner.js';

export type AssistantStatus = 'idle' | 'listening' | 'thinking' | 'speaking';

export type VyomEvent =
  | { type: 'status_change'; status: AssistantStatus }
  | { type: 'clap_detected' }
  | { type: 'bugs_loaded'; bugs: JiraIssue[] }
  | { type: 'plan_ready'; plan: FixPlan }
  | { type: 'change_applied'; issueKey: string; files: string[] }
  | { type: 'log'; level: 'info' | 'warn' | 'error' | 'success'; message: string };

let _wss: WebSocketServer | null = null;

export function initWebSocketServer(port: number): WebSocketServer {
  _wss = new WebSocketServer({ port });

  _wss.on('connection', (ws) => {
    logger.info('Dashboard connected');
    ws.on('close', () => logger.info('Dashboard disconnected'));
    ws.on('error', (err) => logger.error('WS error:', err));
  });

  logger.success(`WebSocket server listening on ws://localhost:${port}`);
  return _wss;
}

export function broadcast(event: VyomEvent): void {
  if (!_wss) return;
  const payload = JSON.stringify(event);
  _wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

export function setStatus(status: AssistantStatus): void {
  broadcast({ type: 'status_change', status });
}
