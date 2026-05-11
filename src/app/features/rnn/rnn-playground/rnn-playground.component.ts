import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlaygroundParamPanelComponent, Param } from '../../../shared/components/playground-param-panel/playground-param-panel.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';

@Component({
  selector: 'app-rnn-playground',
  standalone: true,
  imports: [CommonModule, RouterLink, PlaygroundParamPanelComponent, CodeSnippetComponent],
  templateUrl: './rnn-playground.component.html',
  styleUrl: './rnn-playground.component.scss',
})
export class RnnPlaygroundComponent {
  readonly complexity = inject(ComplexityService);
  readonly running = signal(false);
  readonly output = signal('Set parameters and click Run to generate text.');

  readonly params = signal<Param[]>([
    { type: 'slider', key: 'seqLen',     label: 'Sequence Length', min: 10, max: 200, step: 10, value: 50 },
    { type: 'slider', key: 'hiddenUnits',label: 'Hidden Units',    min: 32, max: 256, step: 32, value: 128 },
    { type: 'select', key: 'cellType',   label: 'Cell Type', options: [{ label: 'LSTM', value: 'lstm' }, { label: 'GRU', value: 'gru' }, { label: 'RNN', value: 'rnn' }], value: 'lstm' },
    { type: 'slider', key: 'temperature',label: 'Temperature', min: 0.2, max: 2.0, step: 0.1, value: 0.8 },
  ]);

  get codeTabs(): CodeTab[] {
    const p = Object.fromEntries(this.params().map(p => [p.key, p.value]));
    const cellClass = p['cellType'] === 'lstm' ? 'LSTM' : p['cellType'] === 'gru' ? 'GRU' : 'SimpleRNN';
    return [{
      label: 'Python (TensorFlow)', language: 'python',
      code: `model = tf.keras.Sequential([
    tf.keras.layers.Embedding(vocab_size, 64),
    tf.keras.layers.${cellClass}(${p['hiddenUnits']}, return_sequences=True),
    tf.keras.layers.${cellClass}(${Math.floor((p['hiddenUnits'] as number) / 2)}),
    tf.keras.layers.Dense(vocab_size, activation='softmax'),
])
# Temperature sampling: ${p['temperature']}
# Sequence length: ${p['seqLen']}`,
    }];
  }

  onParamChange(e: { key: string; value: unknown }): void {
    this.params.update(ps => ps.map(p => p.key === e.key ? { ...p, value: e.value } as Param : p));
  }
  onReset(): void { this.params.update(ps => ps.map(p => ({ ...p }))); }
  async onRun(): Promise<void> {
    this.running.set(true);
    await new Promise(r => setTimeout(r, 1200));
    this.output.set('the quick brown fox jumps over the lazy dog and then...');
    this.running.set(false);
  }
}
