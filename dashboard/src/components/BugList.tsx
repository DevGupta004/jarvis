import { motion, AnimatePresence } from 'framer-motion';
import type { JiraIssue } from '../store/vyomStore.ts';

const PRIORITY: Record<string, { color: string; bar: number; label: string }> = {
  Highest: { color: '#ff4444', bar: 100, label: '!!' },
  High:    { color: '#ff8800', bar: 75,  label: '!'  },
  Medium:  { color: '#ffd700', bar: 50,  label: '~'  },
  Low:     { color: '#00d4ff', bar: 25,  label: '↓'  },
  Lowest:  { color: '#555',    bar: 10,  label: '↓↓' },
};

interface Props {
  bugs: JiraIssue[];
  resolvedIssues: string[];
  activePlanKey?: string;
}

export function BugList({ bugs, resolvedIssues, activePlanKey }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{
        fontSize: 9, letterSpacing: '0.3em', color: 'rgba(0,212,255,0.5)',
        marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span>JIRA BUGS</span>
        <span style={{
          background: bugs.length > 0 ? 'rgba(255,215,0,0.15)' : 'rgba(0,212,255,0.1)',
          color: bugs.length > 0 ? '#ffd700' : 'rgba(0,212,255,0.5)',
          padding: '2px 8px', borderRadius: 2, fontSize: 9,
        }}>{bugs.length} ASSIGNED</span>
      </div>

      {bugs.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#1a2540', fontSize: 11 }}>
          NO BUGS LOADED
        </div>
      )}

      <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <AnimatePresence>
          {bugs.map((bug, idx) => {
            const p = PRIORITY[bug.priority] ?? PRIORITY.Medium;
            const resolved = resolvedIssues.includes(bug.key);
            const active = bug.key === activePlanKey;

            return (
              <motion.div
                key={bug.key}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: resolved ? 0.45 : 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                style={{
                  padding: '10px 12px',
                  background: active ? 'rgba(0,212,255,0.06)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${active ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.05)'}`,
                  borderLeft: `3px solid ${p.color}`,
                  borderRadius: 4,
                  cursor: 'default',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Priority bar background fill */}
                <div style={{
                  position: 'absolute', bottom: 0, left: 0,
                  height: 2, width: `${p.bar}%`,
                  background: `linear-gradient(90deg, ${p.color}88, transparent)`,
                  transition: 'width 0.6s ease',
                }} />

                {/* Key + badges */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#00d4ff', letterSpacing: '0.05em' }}>
                    {bug.key}
                  </span>
                  {bug.priority === 'Highest' && (
                    <span className="blink" style={{
                      fontSize: 8, padding: '1px 5px', borderRadius: 2,
                      background: 'rgba(255,68,68,0.2)', color: '#ff4444',
                      letterSpacing: '0.15em',
                    }}>CRITICAL</span>
                  )}
                  {resolved && (
                    <span style={{ fontSize: 8, color: '#00ff88', marginLeft: 'auto' }}>✓ FIXED</span>
                  )}
                  {active && !resolved && (
                    <span style={{ fontSize: 8, color: '#ffd700', marginLeft: 'auto', letterSpacing: '0.1em' }}>⟳ PLANNING</span>
                  )}
                </div>

                {/* Summary */}
                <div style={{
                  fontSize: 11, color: '#aaa', lineHeight: 1.4,
                  overflow: 'hidden', display: '-webkit-box',
                  WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                }}>
                  {bug.summary}
                </div>

                {/* Meta */}
                <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 9, color: p.color, letterSpacing: '0.1em' }}>{bug.priority.toUpperCase()}</span>
                  <span style={{ fontSize: 9, color: '#333' }}>·</span>
                  <span style={{ fontSize: 9, color: '#444' }}>{bug.status}</span>
                  {bug.labels.slice(0, 2).map((l) => (
                    <span key={l} style={{
                      fontSize: 8, padding: '1px 5px', borderRadius: 2,
                      background: 'rgba(0,212,255,0.08)', color: 'rgba(0,212,255,0.5)',
                    }}>{l}</span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
