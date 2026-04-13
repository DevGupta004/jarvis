import { motion } from 'framer-motion';
import type { AssistantStatus } from '../store/vyomStore.ts';

const STATUS_CONFIG: Record<AssistantStatus, { color: string; label: string; desc: string }> = {
  idle:         { color: '#00d4ff', label: 'STANDBY',    desc: 'All systems nominal' },
  listening:    { color: '#00ff88', label: 'LISTENING',  desc: 'Voice input active' },
  thinking:     { color: '#ffd700', label: 'PROCESSING', desc: 'Claude reasoning...' },
  speaking:     { color: '#ff88ff', label: 'SPEAKING',   desc: 'Audio output active' },
  disconnected: { color: '#334',    label: 'OFFLINE',    desc: 'Backend unreachable' },
};

interface Props {
  status: AssistantStatus;
  name: string;
}

export function StatusOrb({ status, name }: Props) {
  const { color, label, desc } = STATUS_CONFIG[status];
  const isActive = status !== 'disconnected';

  return (
    <div className="flex flex-col items-center select-none" style={{ gap: 20 }}>

      {/* Orbital system */}
      <div style={{ position: 'relative', width: 220, height: 220 }}>

        {/* Outermost dashed ring */}
        <motion.div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          border: `1px dashed ${color}22`,
        }}
          animate={isActive ? { rotate: 360 } : {}}
          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        />

        {/* Outer ring — slow spin with dots */}
        <motion.div style={{
          position: 'absolute', inset: 12, borderRadius: '50%',
          border: `1px solid ${color}33`,
          boxShadow: `0 0 12px ${color}11`,
        }}
          animate={isActive ? { rotate: -360 } : {}}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        >
          {/* Orbit dot */}
          <div style={{
            position: 'absolute', top: -4, left: '50%', transform: 'translateX(-50%)',
            width: 8, height: 8, borderRadius: '50%',
            background: color, boxShadow: `0 0 8px ${color}`,
          }} />
        </motion.div>

        {/* Middle ring — faster reverse spin */}
        <motion.div style={{
          position: 'absolute', inset: 30, borderRadius: '50%',
          border: `1px solid ${color}55`,
        }}
          animate={isActive ? { rotate: 360 } : {}}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        >
          <div style={{
            position: 'absolute', bottom: -3, right: '30%',
            width: 6, height: 6, borderRadius: '50%',
            background: color, opacity: 0.7,
          }} />
        </motion.div>

        {/* Glow halo */}
        <motion.div style={{
          position: 'absolute', inset: 48, borderRadius: '50%',
          background: `radial-gradient(circle, ${color}18 0%, transparent 70%)`,
        }}
          animate={isActive ? { scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] } : {}}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Core orb */}
        <motion.div style={{
          position: 'absolute', inset: 54, borderRadius: '50%',
          background: `radial-gradient(circle at 35% 30%, ${color}cc 0%, ${color}55 50%, ${color}22 100%)`,
          boxShadow: `0 0 30px ${color}55, 0 0 60px ${color}22, inset 0 0 20px ${color}33`,
        }}
          animate={isActive ? {
            boxShadow: [
              `0 0 30px ${color}44, 0 0 60px ${color}11`,
              `0 0 50px ${color}88, 0 0 90px ${color}33`,
              `0 0 30px ${color}44, 0 0 60px ${color}11`,
            ],
          } : {}}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Sweep inside orb */}
          <motion.div style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            background: `conic-gradient(from 0deg, transparent 75%, ${color}44 100%)`,
            opacity: 0.6,
          }}
            animate={isActive ? { rotate: 360 } : {}}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          />
          {/* Center dot */}
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{
              width: 10, height: 10, borderRadius: '50%',
              background: '#fff', opacity: 0.9,
              boxShadow: `0 0 10px ${color}`,
            }} />
          </div>
        </motion.div>

        {/* Arc label top-left */}
        <div style={{
          position: 'absolute', top: 16, left: 10,
          fontSize: 9, letterSpacing: '0.15em', color: `${color}77`,
        }}>SYS</div>
        <div style={{
          position: 'absolute', top: 16, right: 10,
          fontSize: 9, letterSpacing: '0.15em', color: `${color}77`,
        }}>AI</div>
        <div style={{
          position: 'absolute', bottom: 16, left: 10,
          fontSize: 9, letterSpacing: '0.15em', color: `${color}55`,
        }}>v1.0</div>
        <div style={{
          position: 'absolute', bottom: 16, right: 6,
          fontSize: 9, letterSpacing: '0.15em', color: `${color}55`,
        }}>CORE</div>
      </div>

      {/* Name + status */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 28, fontWeight: 700, letterSpacing: '0.4em',
          color, fontFamily: 'JetBrains Mono',
          textShadow: `0 0 20px ${color}88`,
        }}>
          {name.toUpperCase()}
        </div>
        <div style={{ marginTop: 4, fontSize: 11, letterSpacing: '0.3em', color: `${color}99` }}>
          {label}
        </div>
        <div style={{ marginTop: 2, fontSize: 10, color: '#334', letterSpacing: '0.1em' }}>
          {desc}
        </div>
      </div>
    </div>
  );
}
