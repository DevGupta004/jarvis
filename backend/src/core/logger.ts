import chalk from 'chalk';

type Level = 'info' | 'warn' | 'error' | 'debug' | 'success';

function timestamp(): string {
  return new Date().toLocaleTimeString('en-US', { hour12: false });
}

const PREFIX: Record<Level, string> = {
  info: chalk.cyan('ℹ'),
  warn: chalk.yellow('⚠'),
  error: chalk.red('✖'),
  debug: chalk.gray('◌'),
  success: chalk.green('✔'),
};

function log(level: Level, ...args: unknown[]): void {
  const line = `${chalk.gray(timestamp())} ${PREFIX[level]} ${args.join(' ')}`;
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (...args: unknown[]) => log('info', ...args),
  warn: (...args: unknown[]) => log('warn', ...args),
  error: (...args: unknown[]) => log('error', ...args),
  debug: (...args: unknown[]) => log('debug', ...args),
  success: (...args: unknown[]) => log('success', ...args),
};
