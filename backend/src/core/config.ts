import 'dotenv/config';

export interface Config {
  // Claude
  ANTHROPIC_API_KEY: string;
  // Jira
  JIRA_URL: string;
  JIRA_EMAIL: string;
  JIRA_API_TOKEN: string;
  JIRA_ALLOW_WRITE: boolean;
  // Assistant identity
  ASSISTANT_NAME: string;
  ASSISTANT_USER: string;
  ASSISTANT_VOICE: string;
  // Voice I/O
  VOICE_ENABLED: boolean;       // controls /usr/bin/say — independent of DRY_RUN
  VOICE_BACKEND: 'google' | 'openai';
  // Wake commands
  WAKE_CLAP_ENABLED: boolean;
  WAKE_CLAP_COUNT: number;
  WAKE_VOICE_ENABLED: boolean;
  WAKE_VOICE_WORDS: string[];   // e.g. ["hello vyom", "hey vyom", "ok vyom"]
  // Clap tuning
  CLAP_THRESHOLD: number;
  CLAP_WINDOW_MS: number;
  CLAP_COOLDOWN_MS: number;
  // Server
  SERVER_PORT: number;
  // Safety
  DRY_RUN: boolean;             // prevents file writes + shell commands; does NOT affect voice
}

class ConfigError extends Error {
  constructor(missing: string[]) {
    super(`Missing required env vars: ${missing.join(', ')}\nCopy .env.example to .env and fill in values.`);
    this.name = 'ConfigError';
  }
}

let _config: Config | null = null;

export function getConfig(): Config {
  if (_config) return _config;

  const required = ['ANTHROPIC_API_KEY', 'JIRA_URL', 'JIRA_EMAIL', 'JIRA_API_TOKEN'];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) throw new ConfigError(missing);

  const rawWakeWords = process.env.WAKE_VOICE_WORDS ?? 'hello vyom,hey vyom,ok vyom,wake up vyom';
  const wakeWords = rawWakeWords.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);

  _config = {
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY!,
    JIRA_URL: process.env.JIRA_URL!,
    JIRA_EMAIL: process.env.JIRA_EMAIL!,
    JIRA_API_TOKEN: process.env.JIRA_API_TOKEN!,
    JIRA_ALLOW_WRITE: process.env.JIRA_ALLOW_WRITE === 'true',
    ASSISTANT_NAME: process.env.ASSISTANT_NAME ?? 'Vyom',
    ASSISTANT_USER: process.env.ASSISTANT_USER ?? 'Dev',
    ASSISTANT_VOICE: process.env.ASSISTANT_VOICE ?? 'Alex',
    VOICE_ENABLED: process.env.VOICE_ENABLED !== 'false',  // default true
    VOICE_BACKEND: (process.env.VOICE_BACKEND as Config['VOICE_BACKEND']) ?? 'google',
    WAKE_CLAP_ENABLED: process.env.WAKE_CLAP_ENABLED !== 'false',
    WAKE_CLAP_COUNT: Number(process.env.WAKE_CLAP_COUNT ?? 2),
    WAKE_VOICE_ENABLED: process.env.WAKE_VOICE_ENABLED === 'true',
    WAKE_VOICE_WORDS: wakeWords,
    CLAP_THRESHOLD: Number(process.env.CLAP_THRESHOLD ?? 2000),
    CLAP_WINDOW_MS: Number(process.env.CLAP_WINDOW_MS ?? 1500),
    CLAP_COOLDOWN_MS: Number(process.env.CLAP_COOLDOWN_MS ?? 3000),
    SERVER_PORT: Number(process.env.SERVER_PORT ?? 3333),
    DRY_RUN: process.env.DRY_RUN === 'true',
  };

  return _config;
}

// Reset singleton — useful for tests
export function resetConfig(): void { _config = null; }
