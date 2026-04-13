import { useEffect, useRef } from 'react';
import { useVyomStore, type JiraIssue, type FixPlan, type LogEntry } from '../store/vyomStore.ts';

const WS_URL = 'ws://localhost:3334';

export function useVyomSocket() {
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    function connect() {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        useVyomStore.getState().setConnected(true);
        useVyomStore.getState().addLog({ level: 'success', message: 'Connected to Vyom backend' });
      };

      ws.onclose = () => {
        useVyomStore.getState().setConnected(false);
        useVyomStore.getState().addLog({ level: 'warn', message: 'Disconnected — retrying in 3s...' });
        setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        useVyomStore.getState().addLog({ level: 'error', message: 'WebSocket connection error' });
      };

      ws.onmessage = (evt) => {
        try {
          const event = JSON.parse(evt.data as string) as Record<string, unknown>;
          handleEvent(event);
        } catch {
          useVyomStore.getState().addLog({ level: 'error', message: `Invalid WS message: ${evt.data}` });
        }
      };
    }

    connect();
    return () => {
      wsRef.current?.close();
    };
  }, []); // intentionally empty — connection is set up once on mount
}

function handleEvent(event: Record<string, unknown>): void {
  // Always call getState() to get fresh actions — avoids stale closure
  const store = useVyomStore.getState();

  switch (event.type) {
    case 'status_change':
      store.setStatus(event.status as Parameters<typeof store.setStatus>[0]);
      break;
    case 'clap_detected':
      store.setStatus('speaking');
      store.addLog({ level: 'info', message: 'Double clap detected!' });
      break;
    case 'bugs_loaded':
      store.setBugs(event.bugs as JiraIssue[]);
      store.addLog({ level: 'info', message: `Loaded ${(event.bugs as unknown[]).length} Jira bugs` });
      break;
    case 'plan_ready':
      store.setPendingPlan(event.plan as FixPlan);
      store.addPlan(event.plan as FixPlan);
      store.addLog({ level: 'info', message: `Fix plan ready for ${(event.plan as FixPlan).issueKey}` });
      break;
    case 'change_applied':
      store.setPendingPlan(null);
      store.markResolved(event.issueKey as string);
      store.addLog({ level: 'success', message: `Fix applied: ${event.issueKey} — ${(event.files as string[]).join(', ')}` });
      break;
    case 'log':
      store.addLog({ level: event.level as LogEntry['level'], message: event.message as string });
      break;
  }
}
