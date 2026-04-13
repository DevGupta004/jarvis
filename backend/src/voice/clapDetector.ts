import { spawn } from 'child_process';
import { getConfig } from '../core/config.js';
import { logger } from '../core/logger.js';

const SAMPLE_RATE = 16000;
const FRAMES_PER_BUFFER = 1024;
const COOLDOWN_MS = 3000;

function rms(buffer: Buffer): number {
  let sum = 0;
  // 16-bit signed PCM, little-endian
  for (let i = 0; i < buffer.length - 1; i += 2) {
    const sample = buffer.readInt16LE(i);
    sum += sample * sample;
  }
  return Math.sqrt(sum / (buffer.length / 2));
}

export async function startClapDaemon(onDoubleClap: () => void): Promise<void> {
  const { CLAP_THRESHOLD, CLAP_WINDOW_MS } = getConfig();

  const ffmpeg = spawn('ffmpeg', [
    '-f', 'avfoundation', '-i', ':0',
    '-ar', String(SAMPLE_RATE),
    '-ac', '1',
    '-f', 's16le',
    'pipe:1',
  ], { stdio: ['ignore', 'pipe', 'ignore'] });

  const clapTimestamps: number[] = [];
  let lastTrigger = 0;

  ffmpeg.stdout!.on('data', (chunk: Buffer) => {
    const amplitude = rms(chunk);
    const now = Date.now();

    if (amplitude > CLAP_THRESHOLD) {
      // Debounce: ignore if within 100ms of last clap (same clap, multiple chunks)
      const last = clapTimestamps.at(-1) ?? 0;
      if (now - last < 100) return;

      clapTimestamps.push(now);
      logger.debug(`Clap detected (RMS: ${amplitude.toFixed(0)})`);

      // Keep only timestamps within the window
      const windowStart = now - CLAP_WINDOW_MS;
      const recent = clapTimestamps.filter((t) => t >= windowStart);
      clapTimestamps.length = 0;
      clapTimestamps.push(...recent);

      if (recent.length >= 2 && now - lastTrigger > COOLDOWN_MS) {
        lastTrigger = now;
        clapTimestamps.length = 0;
        logger.info('Double clap detected!');
        onDoubleClap();
      }
    }
  });

  ffmpeg.on('error', (err: Error) => logger.error('ffmpeg audio error:', err));
  logger.info(`Clap daemon listening (threshold: ${CLAP_THRESHOLD}, window: ${CLAP_WINDOW_MS}ms)...`);

  // Keep process alive
  await new Promise(() => {});
}
