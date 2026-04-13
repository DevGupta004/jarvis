/**
 * Unified wake detector — shares a single naudiodon mic stream.
 *
 * Clap detection:   checks RMS amplitude spike per chunk
 * Voice wake:       accumulates chunks into 3s windows, writes temp WAV,
 *                   transcribes via Google STT, matches against WAKE_VOICE_WORDS
 */

import { spawn } from 'child_process';
import { writeFileSync, unlinkSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { getConfig } from '../core/config.js';
import { logger } from '../core/logger.js';
import { logWakeCommands } from './wakeCommands.js';
import type { WakeTrigger } from './wakeCommands.js';

const SAMPLE_RATE = 16000;
const FRAMES_PER_BUFFER = 1024;
const BYTES_PER_SAMPLE = 2; // 16-bit
const VOICE_WINDOW_SECS = 3;
const VOICE_BUFFER_BYTES = SAMPLE_RATE * BYTES_PER_SAMPLE * VOICE_WINDOW_SECS;

function rms(buffer: Buffer): number {
  let sum = 0;
  for (let i = 0; i < buffer.length - 1; i += 2) {
    const sample = buffer.readInt16LE(i);
    sum += sample * sample;
  }
  return Math.sqrt(sum / (buffer.length / 2));
}

function writeWav(pcmData: Buffer, path: string): void {
  const channels = 1;
  const bitsPerSample = 16;
  const byteRate = SAMPLE_RATE * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const dataSize = pcmData.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  writeFileSync(path, Buffer.concat([header, pcmData]));
}

async function transcribeBuffer(pcmData: Buffer): Promise<string | null> {
  const cfg = getConfig();
  const tmpPath = join(tmpdir(), 'vyom_wake.wav');
  try {
    writeWav(pcmData, tmpPath);
    const { SpeechClient } = await import('@google-cloud/speech');
    const client = new SpeechClient();
    const { readFileSync } = await import('fs');
    const audio = { content: readFileSync(tmpPath).toString('base64') };
    const config = { encoding: 'LINEAR16' as const, sampleRateHertz: SAMPLE_RATE, languageCode: 'en-US' };
    const [response] = await client.recognize({ config, audio });
    return response.results?.map((r) => r.alternatives?.[0]?.transcript ?? '').join(' ').toLowerCase() ?? null;
  } catch {
    return null;
  } finally {
    if (existsSync(tmpPath)) unlinkSync(tmpPath);
  }
}

function matchesWakeWord(transcript: string, words: string[]): string | null {
  for (const word of words) {
    if (transcript.includes(word)) return word;
  }
  return null;
}

export async function startWakeDaemon(
  onWake: (trigger: WakeTrigger, detail: string) => void,
): Promise<void> {
  const cfg = getConfig();
  logWakeCommands();

  if (!cfg.WAKE_CLAP_ENABLED && !cfg.WAKE_VOICE_ENABLED) {
    logger.error('No wake commands enabled — set WAKE_CLAP_ENABLED=true or WAKE_VOICE_ENABLED=true in .env');
    return;
  }

  const ffmpeg = spawn('ffmpeg', [
    '-f', 'avfoundation', '-i', ':0',
    '-ar', String(SAMPLE_RATE),
    '-ac', '1',
    '-f', 's16le',
    'pipe:1',
  ], { stdio: ['ignore', 'pipe', 'ignore'] });

  if (!ffmpeg.stdout) {
    logger.error('Failed to start ffmpeg audio stream');
    process.exit(1);
  }

  // ── Clap state ───────────────────────────────────────────
  const clapTimestamps: number[] = [];
  let lastClapTrigger = 0;

  // ── Voice wake state ─────────────────────────────────────
  const voiceBuffers: Buffer[] = [];
  let voiceBufferSize = 0;
  let isTranscribing = false;

  ffmpeg.stdout.on('data', (chunk: Buffer) => {
    const now = Date.now();

    // ── Clap detection ──────────────────────────────────────
    if (cfg.WAKE_CLAP_ENABLED) {
      const amplitude = rms(chunk);
      if (amplitude > cfg.CLAP_THRESHOLD) {
        const lastClap = clapTimestamps.at(-1) ?? 0;
        if (now - lastClap > 100) { // debounce same clap
          clapTimestamps.push(now);
          logger.debug(`Clap! RMS=${amplitude.toFixed(0)}`);
        }

        // Keep only claps within the window
        const cutoff = now - cfg.CLAP_WINDOW_MS;
        const recent = clapTimestamps.filter((t) => t >= cutoff);
        clapTimestamps.length = 0;
        clapTimestamps.push(...recent);

        if (recent.length >= cfg.WAKE_CLAP_COUNT && now - lastClapTrigger > cfg.CLAP_COOLDOWN_MS) {
          lastClapTrigger = now;
          clapTimestamps.length = 0;
          logger.info(`Wake: ${cfg.WAKE_CLAP_COUNT}-clap detected`);
          onWake('clap', `${cfg.WAKE_CLAP_COUNT} claps`);
        }
      }
    }

    // ── Voice wake accumulation ─────────────────────────────
    if (cfg.WAKE_VOICE_ENABLED && !isTranscribing) {
      voiceBuffers.push(chunk);
      voiceBufferSize += chunk.length;

      if (voiceBufferSize >= VOICE_BUFFER_BYTES) {
        const pcm = Buffer.concat(voiceBuffers);
        voiceBuffers.length = 0;
        voiceBufferSize = 0;
        isTranscribing = true;

        transcribeBuffer(pcm).then((transcript) => {
          isTranscribing = false;
          if (!transcript) return;
          const matched = matchesWakeWord(transcript, cfg.WAKE_VOICE_WORDS);
          if (matched) {
            logger.info(`Wake: voice trigger matched "${matched}" in "${transcript}"`);
            onWake('voice', matched);
          }
        });
      }
    }
  });

  ffmpeg.on('error', (err: Error) => logger.error('ffmpeg audio error:', err));
  ffmpeg.on('close', (code) => { if (code !== 0) logger.error(`ffmpeg exited with code ${code}`); });

  logger.success(`Wake daemon running on mic (clap: ${cfg.WAKE_CLAP_ENABLED}, voice: ${cfg.WAKE_VOICE_ENABLED})`);
  await new Promise(() => {}); // keep alive
}
