import { execSync } from 'child_process';
import { writeFileSync, unlinkSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { getConfig } from '../core/config.js';
import { logger } from '../core/logger.js';

const TMP_WAV = join(tmpdir(), 'vyom_listen.wav');

async function transcribeGoogle(wavPath: string): Promise<string | null> {
  const { SpeechClient } = await import('@google-cloud/speech');
  const client = new SpeechClient();

  const { readFileSync } = await import('fs');
  const audio = { content: readFileSync(wavPath).toString('base64') };
  const config = {
    encoding: 'LINEAR16' as const,
    sampleRateHertz: 16000,
    languageCode: 'en-US',
  };

  const [response] = await client.recognize({ config, audio });
  const transcript = response.results
    ?.map((r) => r.alternatives?.[0]?.transcript)
    .filter(Boolean)
    .join(' ');

  return transcript ?? null;
}

async function transcribeOpenAI(wavPath: string): Promise<string | null> {
  const Anthropic = await import('@anthropic-ai/sdk');
  // OpenAI Whisper via direct API call
  const { default: fetch } = await import('node-fetch' as never) as never as { default: typeof globalThis.fetch };
  const { readFileSync } = await import('fs');

  const formData = new FormData();
  const blob = new Blob([readFileSync(wavPath)], { type: 'audio/wav' });
  formData.append('file', blob, 'audio.wav');
  formData.append('model', 'whisper-1');

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: formData,
  });

  if (!response.ok) {
    logger.error('Whisper API error:', await response.text());
    return null;
  }

  const json = await response.json() as { text: string };
  return json.text ?? null;
}

function recordAudio(durationSecs = 5): void {
  // Use sox (brew install sox) to record from default mic
  try {
    execSync(
      `sox -d -r 16000 -c 1 -b 16 "${TMP_WAV}" trim 0 ${durationSecs}`,
      { stdio: 'inherit', timeout: (durationSecs + 3) * 1000 },
    );
  } catch {
    // sox exits non-zero on trim end — that's normal
  }
}

export async function listenOnce(durationSecs = 5): Promise<string | null> {
  const { VOICE_BACKEND, DRY_RUN } = getConfig();

  if (DRY_RUN) {
    logger.warn('[DRY_RUN] Would listen for voice. Returning mock text.');
    return 'show me my jira bugs';
  }

  logger.info(`Listening for ${durationSecs}s...`);
  recordAudio(durationSecs);

  if (!existsSync(TMP_WAV)) {
    logger.error('Recording failed — WAV file not created. Is sox installed? (brew install sox)');
    return null;
  }

  try {
    const text = VOICE_BACKEND === 'openai'
      ? await transcribeOpenAI(TMP_WAV)
      : await transcribeGoogle(TMP_WAV);

    if (text) logger.info(`Heard: "${text}"`);
    else logger.warn('Could not transcribe audio.');
    return text;
  } finally {
    if (existsSync(TMP_WAV)) unlinkSync(TMP_WAV);
  }
}
