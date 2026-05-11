import { Injectable, signal } from '@angular/core';

export type ModelId = 'cnn' | 'rnn' | 'transformer' | 'gan' | 'autoencoder';
export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

@Injectable({ providedIn: 'root' })
export class TfjsLoaderService {
  private cache = new Map<ModelId, unknown>();
  readonly loadState = signal<Record<ModelId, LoadState>>({
    cnn: 'idle', rnn: 'idle', transformer: 'idle', gan: 'idle', autoencoder: 'idle',
  });

  async load(id: ModelId): Promise<unknown> {
    if (this.cache.has(id)) return this.cache.get(id);
    this.setState(id, 'loading');
    try {
      const tf = await import('@tensorflow/tfjs');
      const model = await tf.loadLayersModel(`assets/models/${id}/model.json`);
      this.cache.set(id, model);
      this.setState(id, 'ready');
      return model;
    } catch {
      this.setState(id, 'error');
      throw new Error(`Failed to load model: ${id}`);
    }
  }

  private setState(id: ModelId, state: LoadState): void {
    this.loadState.update(s => ({ ...s, [id]: state }));
  }
}
