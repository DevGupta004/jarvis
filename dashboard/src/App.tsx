import { AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';
import { useVyomStore } from './store/vyomStore.ts';
import { useVyomSocket } from './hooks/useVyomSocket.ts';
import { AssistantHeader } from './components/AssistantHeader.tsx';
import { StatusOrb } from './components/StatusOrb.tsx';
import { BugList } from './components/BugList.tsx';
import { PlanCard } from './components/PlanCard.tsx';
import { InlineApproval } from './components/InlineApproval.tsx';
import { LiveLog } from './components/LiveLog.tsx';

const ASSISTANT_NAME = import.meta.env.VITE_ASSISTANT_NAME ?? 'Vyom';
const API_BASE = '/api';

export default function App() {
  useVyomSocket();
  const { status, connected, claudeStatus, bugs, plans, pendingPlan, resolvedIssues, logs, setPendingPlan, setClaudeStatus } = useVyomStore();

  useEffect(() => {
    async function poll() {
      try {
        const res = await fetch(`${API_BASE}/claude-status`);
        const data = await res.json() as { status: 'connected' | 'disconnected' | 'checking' };
        setClaudeStatus(data.status);
      } catch {
        setClaudeStatus('disconnected');
      }
    }
    poll();
    const interval = setInterval(poll, 30_000);
    return () => clearInterval(interval);
  }, [setClaudeStatus]);

  async function handleApprove(issueKey: string) {
    await fetch(`${API_BASE}/approve`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ issueKey }),
    });
    setPendingPlan(null);
  }

  async function handleReject(issueKey: string) {
    await fetch(`${API_BASE}/reject`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ issueKey }),
    });
    setPendingPlan(null);
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Top bar */}
      <AssistantHeader name={ASSISTANT_NAME} connected={connected} bugCount={bugs.length} />

      {/* 3-column layout */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

        {/* Left — Jira bugs */}
        <div className="hud-panel hud-panel-inner" style={{
          width: 280, flexShrink: 0,
          borderRight: '1px solid rgba(0,212,255,0.1)',
          padding: 16, overflowY: 'auto',
          background: 'rgba(0,4,12,0.6)',
        }}>
          <BugList bugs={bugs} resolvedIssues={resolvedIssues} activePlanKey={pendingPlan?.issueKey} />
        </div>

        {/* Center — Orb + Inline approval + Plans */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

          {/* Orb */}
          <div className="hud-panel hud-panel-inner" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '28px 0', flexShrink: 0,
            borderBottom: '1px solid rgba(0,212,255,0.08)',
            background: 'rgba(0,2,8,0.7)',
          }}>
            <StatusOrb status={status} name={ASSISTANT_NAME} />
          </div>

          {/* Inline approval + plan history */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <AnimatePresence>
              {pendingPlan && (
                <InlineApproval
                  key={pendingPlan.issueKey}
                  plan={pendingPlan}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              )}
            </AnimatePresence>
            <PlanCard plans={plans} resolvedIssues={resolvedIssues} />
          </div>
        </div>

        {/* Right — Live log */}
        <div className="hud-panel hud-panel-inner" style={{
          width: 300, flexShrink: 0,
          borderLeft: '1px solid rgba(0,212,255,0.1)',
          padding: 16, overflow: 'hidden',
          background: 'rgba(0,4,12,0.6)',
          display: 'flex', flexDirection: 'column',
        }}>
          <LiveLog logs={logs} />
        </div>
      </div>

      {/* Bottom status bar */}
      <div style={{
        height: 28, flexShrink: 0,
        borderTop: '1px solid rgba(0,212,255,0.1)',
        background: 'rgba(0,4,12,0.95)',
        display: 'flex', alignItems: 'center',
        padding: '0 20px', gap: 24,
      }}>
        {[
          { label: 'API', value: 'localhost:3333' },
          { label: 'WS', value: 'localhost:3334' },
          { label: 'PLANS', value: String(plans.length) },
          { label: 'RESOLVED', value: String(resolvedIssues.length) },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 8, letterSpacing: '0.2em', color: 'rgba(0,212,255,0.3)' }}>{label}</span>
            <span style={{ fontSize: 9, color: 'rgba(0,212,255,0.6)' }}>{value}</span>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 8, letterSpacing: '0.2em', color: 'rgba(0,212,255,0.3)' }}>CLAUDE</span>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: claudeStatus === 'connected' ? '#00ff88'
              : claudeStatus === 'checking' ? '#ffaa00'
              : '#ff4444',
            boxShadow: claudeStatus === 'connected' ? '0 0 6px #00ff88'
              : claudeStatus === 'checking' ? '0 0 6px #ffaa00'
              : '0 0 6px #ff4444',
          }} />
          <span style={{ fontSize: 9, color: 'rgba(0,212,255,0.6)' }}>{claudeStatus.toUpperCase()}</span>
        </div>
        <div style={{ marginLeft: 'auto', fontSize: 8, letterSpacing: '0.15em', color: 'rgba(0,212,255,0.2)' }}>
          VYOM AI ASSISTANT · PERSONAL USE
        </div>
      </div>
    </div>
  );
}
