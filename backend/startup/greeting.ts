import { getConfig } from '../src/core/config.js';
import { say, greet } from '../src/voice/speaker.js';
import { fetchMyOpenBugs } from '../src/jira/connector.js';
import { broadcast } from '../src/server/events.js';
import { setBugs } from '../src/server/api.js';
import { logger } from '../src/core/logger.js';

export async function runGreeting(): Promise<void> {
  greet();

  try {
    const bugs = await Promise.race([
      fetchMyOpenBugs(20),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 15000)),
    ]);

    // Push bugs to dashboard
    setBugs(bugs);
    broadcast({ type: 'bugs_loaded', bugs });

    if (bugs.length === 0) {
      say(`No open bugs today. Have a great day!`);
    } else {
      say(`You have ${bugs.length} open Jira bug${bugs.length > 1 ? 's' : ''} assigned to you.`);
    }
  } catch (err) {
    logger.warn('Could not fetch Jira bugs for greeting:', err);
  }
}
