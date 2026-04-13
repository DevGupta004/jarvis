#!/usr/bin/env node
import 'dotenv/config';
import { getConfig } from './core/config.js';
import { logger } from './core/logger.js';

const args = process.argv.slice(2);
const flag = args[0];

async function main() {
  switch (flag) {
    case '--greet': {
      const { runGreeting } = await import('../startup/greeting.js');
      await runGreeting();
      break;
    }

    case '--wake-daemon': {
      const { startWakeDaemon } = await import('./voice/wakeDetector.js');
      const { runGreeting } = await import('../startup/greeting.js');
      const { broadcast, initWebSocketServer, setStatus } = await import('./server/events.js');
      const { startApiServer } = await import('./server/api.js');

      const cfg = getConfig();

      // Start servers only if not already bound (allows running alongside --server)
      try { initWebSocketServer(cfg.SERVER_PORT + 1); } catch { /* already running */ }
      try { startApiServer(cfg.SERVER_PORT); } catch { /* already running */ }

      // Greet on startup
      await runGreeting();

      await startWakeDaemon(async (trigger, detail) => {
        broadcast({ type: 'clap_detected' });
        setStatus('speaking');
        logger.info(`Wake trigger: ${trigger} (${detail})`);
        await runGreeting();
        setStatus('idle');
      });
      break;
    }

    // Legacy alias
    case '--clap-daemon': {
      process.argv[2] = '--wake-daemon';
      await main();
      break;
    }

    case '--server': {
      const { initWebSocketServer, setStatus } = await import('./server/events.js');
      const { startApiServer } = await import('./server/api.js');
      const { loadPlugins } = await import('./plugins/loader.js');

      const cfg = getConfig();
      initWebSocketServer(cfg.SERVER_PORT + 1);
      startApiServer(cfg.SERVER_PORT);
      await loadPlugins();
      setStatus('idle');
      logger.success(`Vyom server started. API: http://localhost:${cfg.SERVER_PORT} | WS: ws://localhost:${cfg.SERVER_PORT + 1}`);
      // Keep alive
      await new Promise(() => {});
      break;
    }

    case '--listen': {
      const { listenOnce } = await import('./voice/listener.js');
      const { ask } = await import('./core/claude.js');
      const { say } = await import('./voice/speaker.js');
      const { runCommand } = await import('./core/shellRunner.js');

      logger.info('Voice mode active. Speak a command...');
      const text = await listenOnce();
      if (!text) { logger.warn('Nothing heard.'); break; }

      const intentRaw = await ask(
        `User said: "${text}"\n\nRespond only with JSON: {"intent": "shell"|"jira"|"greet"|"unknown", "command": "string or null"}`,
        'You are an intent classifier. Return only valid JSON.',
        256,
      );
      const intent = JSON.parse(intentRaw);

      if (intent.intent === 'shell' && intent.command) {
        const result = await runCommand(intent.command);
        say(result.slice(0, 200));
      } else if (intent.intent === 'jira') {
        logger.info('Switching to Jira mode...');
        process.argv[2] = '--jira';
        await main();
      } else if (intent.intent === 'greet') {
        const { runGreeting } = await import('../startup/greeting.js');
        await runGreeting();
      } else {
        say('Sorry, I did not understand that command.');
      }
      break;
    }

    case '--jira': {
      const { fetchMyOpenBugs } = await import('./jira/connector.js');
      const { generateFixPlan } = await import('./planner/fixPlanner.js');
      const { applyFileChanges } = await import('./planner/codeEditor.js');
      const { showAndApprove } = await import('./approval/approvalFlow.js');
      const { postComment } = await import('./jira/connector.js');
      const { broadcast, setStatus } = await import('./server/events.js');
      const { setBugs, addPlan, waitForApproval } = await import('./server/api.js');
      const { say } = await import('./voice/speaker.js');

      setStatus('thinking');
      const bugs = await fetchMyOpenBugs();
      setBugs(bugs);
      broadcast({ type: 'bugs_loaded', bugs });

      if (bugs.length === 0) {
        say('No open bugs found. All clear!');
        setStatus('idle');
        break;
      }

      say(`Found ${bugs.length} bug${bugs.length > 1 ? 's' : ''}. Generating fix plans.`);

      for (const bug of bugs) {
        setStatus('thinking');
        const plan = await generateFixPlan(bug);
        addPlan(plan);
        broadcast({ type: 'plan_ready', plan });

        // Try dashboard approval first, fall back to CLI
        let approved: boolean;
        const cfg = getConfig();
        try {
          // If server is running, wait for dashboard; otherwise use CLI
          approved = await Promise.race([
            waitForApproval(bug.key),
            showAndApprove(plan),
          ]);
        } catch {
          approved = await showAndApprove(plan);
        }

        if (approved) {
          setStatus('thinking');
          const modified = applyFileChanges(plan.fileChanges);
          broadcast({ type: 'change_applied', issueKey: bug.key, files: modified });
          if (modified.length) {
            await postComment(bug.key, `Fix applied by Vyom:\n${plan.summary}\n\nFiles changed: ${modified.join(', ')}`);
            say(`Fix applied for ${bug.key}.`);
          }
        } else {
          say(`Skipped ${bug.key}.`);
        }
      }

      setStatus('idle');
      say('All bugs processed.');
      break;
    }

    default: {
      console.log(`
Vyom AI Assistant

Usage:
  tsx src/index.ts --greet          Speak greeting + Jira summary
  tsx src/index.ts --wake-daemon    Start wake listener (clap + voice, auto-starts server)
  tsx src/index.ts --server         Start API + WebSocket server only
  tsx src/index.ts --listen         Listen for one voice command
  tsx src/index.ts --jira           Run Jira fix pipeline
`);
    }
  }
}

main().catch((err) => {
  logger.error('Fatal error:', err);
  process.exit(1);
});
