let sharedAudioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;

  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }

  return sharedAudioCtx;
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }

  const durationSeconds = 0.34;
  const frameCount = Math.floor(ctx.sampleRate * durationSeconds);
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < frameCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.14) * 1.4;
  }

  cachedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Plays a gentle paper-turn rustle layered with a subtle wind-swept sand brush.
 */
export function playPageTurnSound(direction: 'forward' | 'backward'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const buffer = getPinkNoiseBuffer(ctx);

    // Layer 1: Soft paper rustle
    const paperSource = ctx.createBufferSource();
    paperSource.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(1.15, now);

    const startFreq = direction === 'forward' ? 1350 : 1150;
    const peakFreq = direction === 'forward' ? 2350 : 2050;
    const endFreq = direction === 'forward' ? 880 : 780;

    bandpass.frequency.setValueAtTime(startFreq, now);
    bandpass.frequency.exponentialRampToValueAtTime(peakFreq, now + 0.095);
    bandpass.frequency.exponentialRampToValueAtTime(endFreq, now + 0.26);

    const highShelf = ctx.createBiquadFilter();
    highShelf.type = 'lowpass';
    highShelf.frequency.setValueAtTime(4200, now);

    const paperGain = ctx.createGain();
    paperGain.gain.setValueAtTime(0.0001, now);
    paperGain.gain.linearRampToValueAtTime(0.06, now + 0.032);
    paperGain.gain.linearRampToValueAtTime(0.088, now + 0.105);
    paperGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

    paperSource.connect(bandpass);
    bandpass.connect(highShelf);
    highShelf.connect(paperGain);
    paperGain.connect(ctx.destination);

    paperSource.start(now);
    paperSource.stop(now + 0.28);

    // Layer 2: Whisper-soft wind & sand brush trailing gently after the turn
    const sandSource = ctx.createBufferSource();
    sandSource.buffer = buffer;

    const sandFilter = ctx.createBiquadFilter();
    sandFilter.type = 'bandpass';
    sandFilter.Q.setValueAtTime(0.85, now);
    sandFilter.frequency.setValueAtTime(520, now);
    sandFilter.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    sandFilter.frequency.exponentialRampToValueAtTime(380, now + 0.32);

    const sandGain = ctx.createGain();
    sandGain.gain.setValueAtTime(0.0001, now);
    sandGain.gain.linearRampToValueAtTime(0.038, now + 0.09);
    sandGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.33);

    sandSource.connect(sandFilter);
    sandFilter.connect(sandGain);
    sandGain.connect(ctx.destination);

    sandSource.start(now);
    sandSource.stop(now + 0.34);
  } catch {
    // Ignore audio errors if blocked by browser policy
  }
}
