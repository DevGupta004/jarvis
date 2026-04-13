import * as clack from '@clack/prompts';
import chalk from 'chalk';
import { buildDiff } from '../planner/codeEditor.js';
import type { FixPlan } from '../planner/fixPlanner.js';

export async function showAndApprove(plan: FixPlan): Promise<boolean> {
  console.log('\n' + chalk.cyan('━'.repeat(60)));
  console.log(chalk.bold.cyan(`  Fix Plan: ${plan.issueKey}`));
  console.log(chalk.cyan('━'.repeat(60)));
  console.log(chalk.bold('Summary:   ') + plan.summary);
  console.log(chalk.bold('Root Cause:') + ' ' + plan.rootCause);

  if (plan.steps.length) {
    console.log('\n' + chalk.bold.yellow('Steps:'));
    plan.steps.forEach((step, i) => console.log(`  ${chalk.yellow(i + 1 + '.')} ${step}`));
  }

  if (plan.fileChanges.length) {
    console.log('\n' + chalk.bold.yellow('File Changes:'));
    for (const change of plan.fileChanges) {
      console.log(`\n  ${chalk.underline(change.file)}`);
      console.log(chalk.dim(`  ${change.explanation}`));
      const diff = buildDiff(change);
      diff.split('\n').forEach((line) => {
        if (line.startsWith('+') && !line.startsWith('+++')) console.log(chalk.green('  ' + line));
        else if (line.startsWith('-') && !line.startsWith('---')) console.log(chalk.red('  ' + line));
        else if (line.startsWith('@@')) console.log(chalk.cyan('  ' + line));
        else console.log(chalk.gray('  ' + line));
      });
    }
  } else {
    console.log(chalk.dim('\n  No file changes proposed (manual steps only).'));
  }

  console.log('');
  const confirmed = await clack.confirm({ message: `Apply fix for ${plan.issueKey}?` });
  if (clack.isCancel(confirmed)) return false;
  return confirmed as boolean;
}
