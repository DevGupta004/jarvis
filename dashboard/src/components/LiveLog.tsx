import { useEffect, useRef } from 'react';
import type { LogEntry } from '../store/vyomStore.ts';

const LEVEL: Record<LogEntry['level'], { color: string; icon: string }> = {
  info:    { color: '#00d4ff', icon: '›' },
  warn:    { color: '#ffd700', icon: '⚠' },
  error:   { color: '#ff4444', icon: '✖' },
  success: { color: '#00ff88', icon: '✔' },
};

export function LiveLog({ logs }: { logs: LogEntry[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        fontSize: 9, letterSpacing: '0.3em', color: 'rgba(0,212,255,0.5)',
        marginBottom: 12, display: 'flex', justifyContent: 'space-between',
      }}>
        <span>LIVE LOG</span>
        <span style={{ color: '#1a3040' }}>{logs.length} EVENTS</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {logs.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#1a2540', fontSize: 11 }}>
            AWAITING EVENTS
          </div>
        )}
        {logs.map((entry) => {
          const { color, icon } = LEVEL[entry.level];
          return (
            <div key={entry.id} style={{
              display: 'flex', gap: 6, fontSize: 10, lineHeight: 1.5,
              padding: '2px 0',
              borderBottom: '1px solid rgba(255,255,255,0.02)',
            }}>
              <span style={{ color: '#1a3040', flexShrink: 0, fontVariantNumeric: 'tabular-nums', fontSize: 9 }}>
                {entry.time}
              </span>
              <span style={{ color, flexShrink: 0, width: 12 }}>{icon}</span>
              <span style={{ color: '#7a8a9a', wordBreak: 'break-all', fontSize: 10 }}>{entry.message}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
