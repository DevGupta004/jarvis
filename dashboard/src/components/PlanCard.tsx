import { motion, AnimatePresence } from 'framer-motion';
import type { FixPlan } from '../store/vyomStore.ts';

interface Props {
  plans: FixPlan[];
  resolvedIssues: string[];
}

export function PlanCard({ plans, resolvedIssues }: Props) {
  const recent = [...plans].reverse().slice(0, 5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        fontSize: 9, letterSpacing: '0.3em', color: 'rgba(0,212,255,0.5)',
        marginBottom: 12, display: 'flex', justifyContent: 'space-between',
      }}>
        <span>FIX PLANS</span>
        <span style={{ color: '#1a3040' }}>{plans.length} GENERATED</span>
      </div>

      {recent.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#1a2540', fontSize: 11 }}>
          NO PLANS YET
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto' }}>
        <AnimatePresence>
          {recent.map((plan) => {
            const resolved = resolvedIssues.includes(plan.issueKey);
            return (
              <motion.div
                key={plan.issueKey}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  padding: '12px 14px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  borderTop: `2px solid ${resolved ? '#00ff88' : '#ffd700'}`,
                  borderRadius: 4,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: resolved ? '#00ff88' : '#ffd700' }}>
                    {plan.issueKey}
                  </span>
                  <span style={{
                    fontSize: 8, padding: '1px 6px', borderRadius: 2, letterSpacing: '0.1em',
                    background: resolved ? 'rgba(0,255,136,0.1)' : 'rgba(255,215,0,0.1)',
                    color: resolved ? '#00ff88' : '#ffd700',
                  }}>
                    {resolved ? '✓ APPLIED' : '⏳ PENDING'}
                  </span>
                  <span style={{ marginLeft: 'auto', fontSize: 9, color: '#333' }}>
                    {plan.fileChanges.length} file{plan.fileChanges.length !== 1 ? 's' : ''} · {plan.steps.length} steps
                  </span>
                </div>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>{plan.summary}</div>
                <div style={{ fontSize: 10, color: '#444', fontStyle: 'italic' }}>
                  Root: {plan.rootCause}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
