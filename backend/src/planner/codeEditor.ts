import { readFileSync, writeFileSync, existsSync } from 'fs';
import { createTwoFilesPatch } from 'diff';
import { getConfig } from '../core/config.js';
import { logger } from '../core/logger.js';
import type { FileChange } from './fixPlanner.js';

export function applyFileChanges(fileChanges: FileChange[]): string[] {
  const { DRY_RUN } = getConfig();
  const modified: string[] = [];

  for (const change of fileChanges) {
    const { file, oldCode, newCode } = change;

    if (!existsSync(file)) {
      logger.warn(`File not found, skipping: ${file}`);
      continue;
    }

    const original = readFileSync(file, 'utf-8');

    // Trim both sides to handle minor whitespace differences at edges
    const normalizedOriginal = original;
    const normalizedOld = oldCode.trim();

    if (!normalizedOriginal.includes(normalizedOld)) {
      logger.error(`Cannot find exact match for oldCode in ${file}. Skipping.`);
      logger.debug(`Expected to find:\n${normalizedOld}`);
      continue;
    }

    if (DRY_RUN) {
      logger.warn(`[DRY_RUN] Would patch: ${file}`);
      modified.push(file);
      continue;
    }

    // Write backup
    const backupPath = `${file}.jarvis.backup`;
    writeFileSync(backupPath, original, 'utf-8');
    logger.debug(`Backup: ${backupPath}`);

    // Apply patch (replace first occurrence only)
    const updated = normalizedOriginal.replace(normalizedOld, newCode);
    writeFileSync(file, updated, 'utf-8');
    logger.success(`Patched: ${file}`);
    modified.push(file);
  }

  return modified;
}

export function buildDiff(change: FileChange): string {
  const { file, oldCode, newCode } = change;
  return createTwoFilesPatch(`a/${file}`, `b/${file}`, oldCode, newCode, '', '');
}
