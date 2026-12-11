let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Desbloquea el contexto de audio durante una interacción del usuario
 * para que los navegadores permitan reproducir la señal al terminar la IA.
 */
export function unlockNotificationAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // Ignorar en entornos sin soporte de audio
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  volume = 0.18,
  type: OscillatorType = 'sine'
): void {
  const start = ctx.currentTime + startOffsetSec;
  const stop = start + durationSec;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, stop);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(stop + 0.02);
}

/**
 * Señal audible agradable de dos/tres notas ascendentes al finalizar el análisis de factura.
 */
export function playInvoiceReadySound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const trigger = () => {
      scheduleTone(ctx, 587.33, 0, 0.16, 0.18, 'triangle');    // D5
      scheduleTone(ctx, 783.99, 0.13, 0.18, 0.2, 'triangle');  // G5
      scheduleTone(ctx, 1046.5, 0.26, 0.28, 0.22, 'sine');     // C6
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // Ignorar errores de audio
  }
}

/**
 * Señal audible corta de aviso si el análisis no pudo completarse.
 */
export function playInvoiceErrorSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const trigger = () => {
      scheduleTone(ctx, 440, 0, 0.15, 0.14, 'triangle');     // A4
      scheduleTone(ctx, 329.63, 0.16, 0.22, 0.14, 'triangle'); // E4
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // Ignorar errores de audio
  }
}
