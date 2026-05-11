import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlaygroundParamPanelComponent, Param } from '../../../shared/components/playground-param-panel/playground-param-panel.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';

@Component({
  selector: 'app-transformer-playground',
  standalone: true,
  imports: [CommonModule, RouterLink, PlaygroundParamPanelComponent, CodeSnippetComponent],
  templateUrl: './transformer-playground.component.html',
  styleUrl: './transformer-playground.component.scss',
})
export class TransformerPlaygroundComponent {
  readonly complexity = inject(ComplexityService);
  readonly running = signal(false);
  readonly output = signal('Run to see attention weights.');

  // Sample tokens for attention heatmap
  readonly tokens = ['The', 'quick', 'brown', 'fox', 'jumps'];
  attentionMatrix: number[][] = this.tokens.map(() => this.tokens.map(() => Math.random()));

  readonly params = signal<Param[]>([
    { type: 'slider', key: 'numHeads',  label: 'Attention Heads', min: 1, max: 8, step: 1, value: 4 },
    { type: 'slider', key: 'dModel',    label: 'Model Dimension', min: 64, max: 256, step: 64, value: 128 },
    { type: 'slider', key: 'numLayers', label: 'Layers',          min: 1, max: 6, step: 1, value: 2 },
    { type: 'slider', key: 'maxSeqLen', label: 'Max Seq Length',  min: 32, max: 512, step: 32, value: 128 },
  ]);

  get codeTabs(): CodeTab[] {
    const p = Object.fromEntries(this.params().map(p => [p.key, p.value]));
    return [{
      label: 'Python (TensorFlow)', language: 'python',
      code: `transformer = Transformer(
    d_model=${p['dModel']},
    num_heads=${p['numHeads']},
    num_layers=${p['numLayers']},
    dff=${(p['dModel'] as number) * 4},
    max_seq_len=${p['maxSeqLen']},
)`,
    }];
  }

  onParamChange(e: { key: string; value: unknown }): void {
    this.params.update(ps => ps.map(p => p.key === e.key ? { ...p, value: e.value } as Param : p));
  }
  onReset(): void { this.attentionMatrix = this.tokens.map(() => this.tokens.map(() => Math.random())); }
  async onRun(): Promise<void> {
    this.running.set(true);
    await new Promise(r => setTimeout(r, 1000));
    this.attentionMatrix = this.tokens.map(() => {
      const row = this.tokens.map(() => Math.random());
      const sum = row.reduce((a, b) => a + b, 0);
      return row.map(v => v / sum);
    });
    this.output.set(`Attention computed — ${this.params().find(p => p.key === 'numHeads')?.value} heads`);
    this.running.set(false);
  }

  cellOpacity(val: number): string { return val.toFixed(2); }
  cellColor(val: number): string { return `rgba(16,245,165,${val.toFixed(2)})`; }
}
