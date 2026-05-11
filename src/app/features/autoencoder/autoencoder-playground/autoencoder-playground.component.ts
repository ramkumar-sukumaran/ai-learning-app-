import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlaygroundParamPanelComponent, Param } from '../../../shared/components/playground-param-panel/playground-param-panel.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';

@Component({
  selector: 'app-autoencoder-playground',
  standalone: true,
  imports: [CommonModule, RouterLink, PlaygroundParamPanelComponent, CodeSnippetComponent],
  templateUrl: './autoencoder-playground.component.html',
  styleUrl: './autoencoder-playground.component.scss',
})
export class AutoencoderPlaygroundComponent {
  readonly complexity = inject(ComplexityService);
  readonly running = signal(false);
  readonly mseLoss = signal<number | null>(null);

  readonly params = signal<Param[]>([
    { type: 'select', key: 'latentDim', label: 'Latent Dimensions', options: [{ label: '4', value: 4 }, { label: '8', value: 8 }, { label: '16', value: 16 }, { label: '32', value: 32 }], value: 16 },
    { type: 'slider', key: 'encoderDepth', label: 'Encoder Depth', min: 1, max: 4, step: 1, value: 2 },
    { type: 'select', key: 'activation', label: 'Activation', options: [{ label: 'ReLU', value: 'relu' }, { label: 'Sigmoid', value: 'sigmoid' }, { label: 'Tanh', value: 'tanh' }], value: 'relu' },
    { type: 'toggle', key: 'denoising', label: 'Denoising Mode', value: false },
  ]);

  get codeTabs(): CodeTab[] {
    const p = Object.fromEntries(this.params().map(p => [p.key, p.value]));
    return [{
      label: 'Python (TensorFlow)', language: 'python',
      code: `# Latent dim: ${p['latentDim']}, Depth: ${p['encoderDepth']}, Activation: ${p['activation']}
${p['denoising'] ? '# Denoising mode: add Gaussian noise to input\n' : ''}autoencoder.compile(optimizer='adam', loss='mse')
autoencoder.fit(x_train, x_train, epochs=50, batch_size=128)
# Reconstruction MSE: ${this.mseLoss() !== null ? this.mseLoss()!.toFixed(4) : 'run to see'}`,
    }];
  }

  onParamChange(e: { key: string; value: unknown }): void {
    this.params.update(ps => ps.map(p => p.key === e.key ? { ...p, value: e.value } as Param : p));
  }
  onReset(): void { this.mseLoss.set(null); }
  async onRun(): Promise<void> {
    this.running.set(true);
    await new Promise(r => setTimeout(r, 1500));
    const latent = this.params().find(p => p.key === 'latentDim')?.value as number;
    this.mseLoss.set(0.15 - (latent / 32) * 0.08 + (Math.random() - 0.5) * 0.01);
    this.running.set(false);
  }
}
