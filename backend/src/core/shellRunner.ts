import { execSync, exec } from 'child_process';
import { promisify } from 'util';
import { getConfig } from './config.js';
import { logger } from './logger.js';

const execAsync = promisify(exec);

const ALLOWED_COMMANDS = new Set([
  'git', 'ls', 'cat', 'echo', 'pwd', 'node', 'npm', 'npx',
  'python3', 'python', 'tsc', 'tsx', 'grep', 'find', 'mkdir',
  'cp', 'mv', 'touch', 'curl', 'open',
]);

export async function runCommand(command: string): Promise<string> {
  const { DRY_RUN } = getConfig();
  const parts = command.trim().split(/\s+/);
  const bin = parts[0];

  if (!ALLOWED_COMMANDS.has(bin)) {
    throw new Error(`Command '${bin}' is not in the allowed list. Add it to ALLOWED_COMMANDS if intended.`);
  }

  if (DRY_RUN) {
    logger.warn(`[DRY_RUN] Would execute: ${command}`);
    return '[dry-run: no output]';
  }

  logger.info(`Running: ${command}`);
  const { stdout, stderr } = await execAsync(command, { timeout: 30_000 });
  if (stderr) logger.warn(stderr.trim());
  return stdout.trim();
}
