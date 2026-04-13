import { readdirSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { logger } from '../core/logger.js';
import type { BasePlugin } from './BasePlugin.js';

const PLUGINS_DIR = resolve(process.cwd(), 'plugins');

const _registry = new Map<string, BasePlugin>();

export async function loadPlugins(): Promise<Map<string, BasePlugin>> {
  if (!existsSync(PLUGINS_DIR)) {
    logger.debug('No plugins/ directory found — skipping plugin load');
    return _registry;
  }

  const files = readdirSync(PLUGINS_DIR).filter((f) => f.endsWith('.ts') || f.endsWith('.js'));

  for (const file of files) {
    const filePath = join(PLUGINS_DIR, file);
    try {
      const mod = await import(filePath);
      const PluginClass = Object.values(mod).find(
        (v): v is new () => BasePlugin =>
          typeof v === 'function' && v.prototype?.name !== undefined,
      );
      if (!PluginClass) continue;
      const plugin = new PluginClass();
      _registry.set(plugin.name, plugin);
      logger.success(`Plugin loaded: ${plugin.name}`);
    } catch (err) {
      logger.error(`Failed to load plugin ${file}:`, err);
    }
  }

  return _registry;
}

export function getPlugin(name: string): BasePlugin | undefined {
  return _registry.get(name);
}
