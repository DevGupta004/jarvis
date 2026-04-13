import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface Props {
  name: string;
  connected: boolean;
  bugCount: number;
}

export function AssistantHeader({ name, connected, bugCount }: Props) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const timeStr = now.toLocaleTimeString('en-US', { hour12: false });
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 20px', height: 48,
      background: 'rgba(0,4,12,0.95)',
      borderBottom: '1px solid rgba(0,212,255,0.15)',
      boxShadow: '0 1px 20px rgba(0,212,255,0.05)',
      flexShrink: 0,
    }}>

      {/* Left — logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <motion.div
            style={{
              width: 8, height: 8, borderRadius: '50%',
              background: connected ? '#00ff88' : '#ff4444',
              boxShadow: connected ? '0 0 8px #00ff88' : '0 0 8px #ff4444',
            }}
            animate={connected ? { opacity: [1, 0.3, 1] } : {}}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span style={{ fontSize: 10, letterSpacing: '0.3em', color: 'rgba(0,212,255,0.5)' }}>◈ AI</span>
        </div>
        <div style={{
          fontSize: 16, fontWeight: 700, letterSpacing: '0.35em',
          color: '#00d4ff', textShadow: '0 0 15px rgba(0,212,255,0.6)',
        }}>
          {name.toUpperCase()}
        </div>
        <div style={{
          fontSize: 9, letterSpacing: '0.2em', color: 'rgba(0,212,255,0.35)',
          paddingLeft: 8, borderLeft: '1px solid rgba(0,212,255,0.2)',
        }}>
          PERSONAL ASSISTANT
        </div>
      </div>

      {/* Center — stats row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        {[
          { label: 'BUGS', value: String(bugCount), color: bugCount > 0 ? '#ffd700' : '#00ff88' },
          { label: 'STATUS', value: connected ? 'ACTIVE' : 'OFFLINE', color: connected ? '#00ff88' : '#ff4444' },
          { label: 'MODE', value: 'DRY-RUN', color: 'rgba(0,212,255,0.5)' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 8, letterSpacing: '0.25em', color: 'rgba(0,212,255,0.35)', marginBottom: 1 }}>{label}</div>
            <div style={{ fontSize: 11, fontWeight: 700, color, letterSpacing: '0.1em' }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Right — date + time */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ fontSize: 10, letterSpacing: '0.15em', color: 'rgba(0,212,255,0.35)' }}>{dateStr}</div>
        <div style={{
          fontSize: 14, fontWeight: 700, letterSpacing: '0.1em',
          color: 'rgba(0,212,255,0.7)', fontVariantNumeric: 'tabular-nums',
        }}>{timeStr}</div>
      </div>
    </div>
  );
}
