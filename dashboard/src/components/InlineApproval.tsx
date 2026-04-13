import { motion } from 'framer-motion';
import type { FixPlan } from '../store/vyomStore.ts';

interface Props {
  plan: FixPlan;
  onApprove: (issueKey: string) => void;
  onReject: (issueKey: string) => void;
}

export function InlineApproval({ plan, onApprove, onReject }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      style={{
        border: '1px solid rgba(255,215,0,0.25)',
        borderTop: '2px solid #ffd700',
        borderRadius: 6,
        background: 'rgba(255,215,0,0.03)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid rgba(255,215,0,0.1)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <span style={{
          fontSize: 9, letterSpacing: '0.2em', padding: '2px 7px',
          background: 'rgba(255,215,0,0.15)', color: '#ffd700', borderRadius: 2,
        }}>AWAITING APPROVAL</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#ffd700' }}>{plan.issueKey}</span>
        <span style={{ fontSize: 11, color: '#888', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {plan.summary}
        </span>
      </div>

      {/* Root cause */}
      <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <span style={{ fontSize: 9, letterSpacing: '0.2em', color: 'rgba(0,212,255,0.4)' }}>ROOT CAUSE  </span>
        <span style={{ fontSize: 11, color: '#777' }}>{plan.rootCause}</span>
      </div>

      {/* Steps */}
      {plan.steps.length > 0 && (
        <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
          <div style={{ fontSize: 9, letterSpacing: '0.2em', color: 'rgba(0,212,255,0.4)', marginBottom: 6 }}>STEPS</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {plan.steps.map((step, i) => (
              <div key={step} style={{ display: 'flex', gap: 8, fontSize: 11 }}>
                <span style={{ color: '#ffd700', flexShrink: 0, width: 16 }}>{i + 1}.</span>
                <span style={{ color: '#888' }}>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* File changes */}
      {plan.fileChanges.length > 0 && (
        <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
          <div style={{ fontSize: 9, letterSpacing: '0.2em', color: 'rgba(0,212,255,0.4)', marginBottom: 8 }}>
            FILE CHANGES ({plan.fileChanges.length})
          </div>
          {plan.fileChanges.map((change) => (
            <div key={change.file} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10, color: '#00d4ff', marginBottom: 4 }}>{change.file}</div>
              <div style={{ fontSize: 10, color: '#555', marginBottom: 6, fontStyle: 'italic' }}>{change.explanation}</div>
              {/* Inline diff — removed */}
              <div style={{ borderRadius: 4, overflow: 'hidden', fontSize: 10 }}>
                <div style={{ background: 'rgba(255,68,68,0.08)', borderLeft: '3px solid #ff4444', padding: '6px 10px', fontFamily: 'monospace', color: '#ff8888', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {'- ' + change.oldCode}
                </div>
                <div style={{ background: 'rgba(0,255,136,0.08)', borderLeft: '3px solid #00ff88', padding: '6px 10px', fontFamily: 'monospace', color: '#00cc66', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {'+ ' + change.newCode}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approve / Reject */}
      <div style={{ padding: '12px 16px', display: 'flex', gap: 10 }}>
        <button
          onClick={() => onApprove(plan.issueKey)}
          style={{
            flex: 1, padding: '9px 0', borderRadius: 4, border: '1px solid rgba(0,255,136,0.3)',
            background: 'rgba(0,255,136,0.08)', color: '#00ff88',
            fontSize: 11, fontWeight: 700, letterSpacing: '0.2em', cursor: 'pointer',
            fontFamily: 'JetBrains Mono, monospace',
            transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0,255,136,0.18)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(0,255,136,0.08)')}
        >
          ✔ APPROVE &amp; APPLY
        </button>
        <button
          onClick={() => onReject(plan.issueKey)}
          style={{
            flex: 1, padding: '9px 0', borderRadius: 4, border: '1px solid rgba(255,68,68,0.3)',
            background: 'rgba(255,68,68,0.06)', color: '#ff6666',
            fontSize: 11, fontWeight: 700, letterSpacing: '0.2em', cursor: 'pointer',
            fontFamily: 'JetBrains Mono, monospace',
            transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,68,68,0.15)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,68,68,0.06)')}
        >
          ✖ REJECT
        </button>
      </div>
    </motion.div>
  );
}
