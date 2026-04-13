import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        jarvis: {
          bg: '#0a0e1a',
          panel: '#0f1520',
          border: '#1a2540',
          cyan: '#00d4ff',
          'cyan-dim': '#0099bb',
          gold: '#ffd700',
          red: '#ff4444',
          green: '#00ff88',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'cyan-glow': '0 0 20px rgba(0, 212, 255, 0.3)',
        'cyan-glow-lg': '0 0 40px rgba(0, 212, 255, 0.5)',
      },
      animation: {
        'pulse-cyan': 'pulse-cyan 2s ease-in-out infinite',
        'spin-slow': 'spin 4s linear infinite',
      },
      keyframes: {
        'pulse-cyan': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(0, 212, 255, 0.3)' },
          '50%': { boxShadow: '0 0 60px rgba(0, 212, 255, 0.8)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
