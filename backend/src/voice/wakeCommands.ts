/**
 * Wake commands — all trigger definitions live here.
 *
 * Configured via .env:
 *   WAKE_CLAP_ENABLED=true        enable double-clap trigger
 *   WAKE_CLAP_COUNT=2             how many claps needed
 *   WAKE_VOICE_ENABLED=true       enable voice wake word trigger
 *   WAKE_VOICE_WORDS=hello vyom,hey vyom,ok vyom,wake up vyom
 *
 * To add a new trigger type: add a new WakeCommand kind here
 * and handle it in wakeDetector.ts.
 */

import { getConfig } from '../core/config.js';
import { logger } from '../core/logger.js';

export type WakeTrigger = 'clap' | 'voice';

export interface WakeCommand {
  type: WakeTrigger;
  trigger: string;       // human-readable description, e.g. "2 claps" or "hello vyom"
  description: string;
}

/** Returns all currently enabled wake commands from config */
export function getWakeCommands(): WakeCommand[] {
  const cfg = getConfig();
  const commands: WakeCommand[] = [];

  if (cfg.WAKE_CLAP_ENABLED) {
    commands.push({
      type: 'clap',
      trigger: `${cfg.WAKE_CLAP_COUNT} claps`,
      description: `Clap ${cfg.WAKE_CLAP_COUNT} times to activate ${cfg.ASSISTANT_NAME}`,
    });
  }

  if (cfg.WAKE_VOICE_ENABLED) {
    for (const word of cfg.WAKE_VOICE_WORDS) {
      commands.push({
        type: 'voice',
        trigger: word,
        description: `Say "${word}" to activate ${cfg.ASSISTANT_NAME}`,
      });
    }
  }

  return commands;
}

export function logWakeCommands(): void {
  const commands = getWakeCommands();
  if (commands.length === 0) {
    logger.warn('No wake commands enabled. Set WAKE_CLAP_ENABLED=true or WAKE_VOICE_ENABLED=true in .env');
    return;
  }
  logger.info('Wake commands active:');
  for (const cmd of commands) {
    logger.info(`  [${cmd.type.toUpperCase()}] ${cmd.trigger} — ${cmd.description}`);
  }
}
