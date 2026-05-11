import { Injectable, signal } from '@angular/core';

export interface Prediction {
  className: string;
  probability: number;
}

export type InferenceState = 'idle' | 'loading-model' | 'running' | 'done' | 'error';

@Injectable({ providedIn: 'root' })
export class CnnInferenceService {
  readonly state    = signal<InferenceState>('idle');
  readonly predictions = signal<Prediction[]>([]);
  readonly errorMsg = signal<string>('');
  readonly backendName = signal<string>('');

  // Cached after first load — mobilenet.MobileNet type not exported, use unknown
  private mobilenet: { classify: (img: HTMLImageElement, topk?: number) => Promise<{ className: string; probability: number }[]> } | null = null;
  private tfReady = false;

  async classify(imageDataUrl: string): Promise<void> {
    this.predictions.set([]);
    this.errorMsg.set('');

    try {
      // ── Step 1: Register TF.js backends (once) ─────────────────────────────
      // Import only backends (not @tensorflow/tfjs which includes tfjs-data →
      // safe-buffer → require('buffer'), breaking esbuild browser bundles).
      if (!this.tfReady) {
        this.state.set('loading-model');
        await import('@tensorflow/tfjs-backend-webgl');
        await import('@tensorflow/tfjs-backend-cpu');
        const tf = await import('@tensorflow/tfjs-core');
        await tf.ready();
        this.backendName.set(tf.getBackend() ?? 'unknown');
        this.tfReady = true;
      }

      // ── Step 2: Load MobileNet weights (once, ~16 MB, cached by browser) ──
      if (!this.mobilenet) {
        this.state.set('loading-model');
        const mobilenetLib = await import('@tensorflow-models/mobilenet');
        this.mobilenet = await mobilenetLib.load({ version: 2, alpha: 1.0 });
      }

      // ── Step 3: Run inference ───────────────────────────────────────────────
      this.state.set('running');
      const img    = await this.dataUrlToImage(imageDataUrl);
      const raw    = await this.mobilenet.classify(img, 5);
      const results = raw.map(r => ({
        className:   r.className.split(',')[0].trim(),
        probability: r.probability,
      }));

      this.predictions.set(results);
      this.state.set('done');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.errorMsg.set(msg);
      this.state.set('error');
    }
  }

  reset(): void {
    this.state.set('idle');
    this.predictions.set([]);
    this.errorMsg.set('');
  }

  private dataUrlToImage(dataUrl: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload  = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to decode image'));
      // Do NOT set crossOrigin for data URLs — causes CORS errors in some browsers
      img.src = dataUrl;
    });
  }
}
