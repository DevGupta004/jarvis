import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AssistantStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'disconnected';

export interface JiraIssue {
  key: string;
  summary: string;
  description: string;
  status: string;
  priority: string;
  url: string;
  stackTrace?: string;
  labels: string[];
  assignee?: string;
  updated: string;
}

export interface FileChange {
  file: string;
  oldCode: string;
  newCode: string;
  explanation: string;
}

export interface FixPlan {
  issueKey: string;
  summary: string;
  rootCause: string;
  steps: string[];
  fileChanges: FileChange[];
}

export interface LogEntry {
  id: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  time: string;
}

interface VyomState {
  // Persisted across refresh
  bugs: JiraIssue[];
  plans: FixPlan[];
  resolvedIssues: string[];
  pendingPlan: FixPlan | null;

  // Session-only (reset on refresh)
  status: AssistantStatus;
  connected: boolean;
  claudeStatus: 'connected' | 'disconnected' | 'checking';
  logs: LogEntry[];

  setStatus: (s: AssistantStatus) => void;
  setConnected: (c: boolean) => void;
  setClaudeStatus: (s: 'connected' | 'disconnected' | 'checking') => void;
  setBugs: (bugs: JiraIssue[]) => void;
  addPlan: (plan: FixPlan) => void;
  setPendingPlan: (plan: FixPlan | null) => void;
  markResolved: (issueKey: string) => void;
  addLog: (entry: Omit<LogEntry, 'id' | 'time'>) => void;
}

export const useVyomStore = create<VyomState>()(
  persist(
    (set) => ({
      // Persisted
      bugs: [],
      plans: [],
      resolvedIssues: [],
      pendingPlan: null,

      // Session-only
      status: 'disconnected',
      connected: false,
      claudeStatus: 'checking',
      logs: [],

      setStatus: (status) => set({ status }),
      setConnected: (connected) => set({ connected, status: connected ? 'idle' : 'disconnected' }),
      setClaudeStatus: (claudeStatus) => set({ claudeStatus }),
      setBugs: (bugs) => set({ bugs }),
      addPlan: (plan) => set((s) => ({
        // avoid duplicates
        plans: s.plans.find((p) => p.issueKey === plan.issueKey)
          ? s.plans
          : [...s.plans, plan],
      })),
      setPendingPlan: (pendingPlan) => set({ pendingPlan }),
      markResolved: (issueKey) => set((s) => ({
        resolvedIssues: s.resolvedIssues.includes(issueKey)
          ? s.resolvedIssues
          : [...s.resolvedIssues, issueKey],
      })),
      addLog: (entry) =>
        set((s) => ({
          logs: [
            ...s.logs.slice(-199),
            { ...entry, id: Math.random().toString(36).slice(2), time: new Date().toLocaleTimeString() },
          ],
        })),
    }),
    {
      name: 'vyom-state',
      // Only persist these keys — status/connected/logs are session-only
      partialize: (state) => ({
        bugs: state.bugs,
        plans: state.plans,
        resolvedIssues: state.resolvedIssues,
        pendingPlan: state.pendingPlan,
      }),
    },
  ),
);
