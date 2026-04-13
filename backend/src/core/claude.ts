import Anthropic from '@anthropic-ai/sdk';
import { getConfig } from './config.js';
import { logger } from './logger.js';

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    _client = new Anthropic({ apiKey: getConfig().ANTHROPIC_API_KEY });
  }
  return _client;
}

export async function ask(
  prompt: string,
  system = 'You are a helpful AI assistant.',
  maxTokens = 4096,
): Promise<string> {
  const client = getClient();
  const response = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: prompt }],
  });

  const block = response.content[0];
  if (block.type !== 'text') throw new Error('Unexpected response type from Claude');
  return block.text;
}

export async function askJSON<T>(
  prompt: string,
  system: string,
  maxTokens = 4096,
): Promise<T> {
  const jsonSystem = `${system}\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no explanation, no code fences.`;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await ask(prompt, jsonSystem, maxTokens);
    try {
      return JSON.parse(raw) as T;
    } catch {
      logger.warn(`Claude returned invalid JSON (attempt ${attempt}/2). Retrying...`);
      if (attempt === 2) throw new Error(`Claude did not return valid JSON after 2 attempts.\nRaw: ${raw}`);
    }
  }

  throw new Error('unreachable');
}
