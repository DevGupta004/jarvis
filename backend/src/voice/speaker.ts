import { execSync, spawnSync } from 'child_process';
import { writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { getConfig } from '../core/config.js';
import { logger } from '../core/logger.js';

// ElevenLabs "Daniel" — deep, calm, British RP — closest to Paul Bettany's JARVIS
const DEFAULT_ELEVENLABS_VOICE_ID = 'onwK4e9ZLuTAKqWW03F9';

async function sayElevenLabs(text: string): Promise<boolean> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return false;

  try {
    const { ElevenLabsClient } = await import('elevenlabs');
    const client = new ElevenLabsClient({ apiKey });

    const voiceId = process.env.ELEVENLABS_VOICE_ID ?? DEFAULT_ELEVENLABS_VOICE_ID;

    const audioStream = await client.textToSpeech.convert(voiceId, {
      text,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.9,
        style: 0.25,
        use_speaker_boost: true,
      },
    });

    // Collect stream into buffer
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const tmpFile = join(tmpdir(), `vyom_speech_${Date.now()}.mp3`);
    writeFileSync(tmpFile, Buffer.concat(chunks));
    spawnSync('afplay', [tmpFile], { stdio: 'ignore' });
    unlinkSync(tmpFile);
    return true;
  } catch (err) {
    logger.warn('ElevenLabs TTS failed, falling back to say:', err);
    return false;
  }
}

function sayFallback(text: string): void {
  const { ASSISTANT_VOICE } = getConfig();
  // Daniel voice at measured pace — closest macOS approximation of Paul Bettany
  execSync(`/usr/bin/say -v "${ASSISTANT_VOICE}" -r 145 "${text}"`, { stdio: 'ignore', timeout: 30_000 });
}

export function say(text: string): void {
  const { VOICE_ENABLED } = getConfig();
  const safe = text.replace(/["`$\\]/g, '');

  if (!VOICE_ENABLED) {
    logger.info(`[VOICE OFF] ${safe}`);
    return;
  }

  logger.debug(`Speaking: ${safe}`);

  sayElevenLabs(safe).then((used) => {
    if (!used) sayFallback(safe);
  }).catch(() => sayFallback(safe));
}

export function greet(): void {
  const { ASSISTANT_NAME, ASSISTANT_USER } = getConfig();
  say(`Good day, ${ASSISTANT_USER}. ${ASSISTANT_NAME} online. All systems nominal.`);
}
