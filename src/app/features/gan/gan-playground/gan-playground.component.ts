import { Component, signal, inject, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlaygroundParamPanelComponent, Param } from '../../../shared/components/playground-param-panel/playground-param-panel.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';

@Component({
  selector: 'app-gan-playground',
  standalone: true,
  imports: [CommonModule, RouterLink, PlaygroundParamPanelComponent, CodeSnippetComponent],
  templateUrl: './gan-playground.component.html',
  styleUrl: './gan-playground.component.scss',
})
export class GanPlaygroundComponent implements AfterViewInit {
  @ViewChild('lossCanvas') lossCanvasRef!: ElementRef<HTMLCanvasElement>;
  readonly complexity = inject(ComplexityService);
  readonly running = signal(false);
  readonly epoch = signal(0);

  private gLoss: number[] = [];
  private dLoss: number[] = [];

  readonly params = signal<Param[]>([
    { type: 'slider', key: 'noiseSize',  label: 'Noise Vector Size', min: 50, max: 200, step: 50, value: 100 },
    { type: 'slider', key: 'genLayers',  label: 'Generator Layers',  min: 2, max: 5, step: 1, value: 4 },
    { type: 'slider', key: 'epochs',     label: 'Training Epochs',   min: 10, max: 100, step: 10, value: 50 },
    { type: 'slider', key: 'lr',         label: 'Learning Rate (×10⁻⁴)', min: 1, max: 10, step: 1, value: 2 },
  ]);

  ngAfterViewInit(): void { this.drawLossChart(); }

  get codeTabs(): CodeTab[] {
    const p = Object.fromEntries(this.params().map(p => [p.key, p.value]));
    return [{
      label: 'Python (TensorFlow)', language: 'python',
      code: `# GAN Training Loop
noise_dim = ${p['noiseSize']}
lr = ${(p['lr'] as number) / 10000}
gen_optimizer = tf.keras.optimizers.Adam(lr, beta_1=0.5)
disc_optimizer = tf.keras.optimizers.Adam(lr, beta_1=0.5)

for epoch in range(${p['epochs']}):
    noise = tf.random.normal([batch_size, noise_dim])
    fake_images = generator(noise, training=True)
    # ... discriminator and generator updates`,
    }];
  }

  onParamChange(e: { key: string; value: unknown }): void {
    this.params.update(ps => ps.map(p => p.key === e.key ? { ...p, value: e.value } as Param : p));
  }
  onReset(): void { this.gLoss = []; this.dLoss = []; this.epoch.set(0); this.drawLossChart(); }
  async onRun(): Promise<void> {
    this.running.set(true);
    this.gLoss = []; this.dLoss = [];
    const epochs = this.params().find(p => p.key === 'epochs')?.value as number;
    for (let i = 0; i < epochs; i++) {
      this.gLoss.push(2 - (i / epochs) * 1.2 + (Math.random() - 0.5) * 0.4);
      this.dLoss.push(1 - (i / epochs) * 0.4 + (Math.random() - 0.5) * 0.3);
      this.epoch.set(i + 1);
      await new Promise(r => setTimeout(r, 30));
      this.drawLossChart();
    }
    this.running.set(false);
  }

  private drawLossChart(): void {
    const canvas = this.lossCanvasRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.offsetWidth; const H = canvas.offsetHeight;
    canvas.width = W; canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    if (!this.gLoss.length) { ctx.fillStyle = 'rgba(100,116,139,0.4)'; ctx.font = '14px Inter'; ctx.textAlign = 'center'; ctx.fillText('Click Run to see loss curves', W/2, H/2); return; }
    const drawLine = (data: number[], color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
      data.forEach((v, i) => {
        const x = (i / data.length) * W; const y = H - (v / 3) * H;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    drawLine(this.gLoss, '#6c63ff');
    drawLine(this.dLoss, '#00d4ff');
    ctx.fillStyle = '#6c63ff'; ctx.font = '11px Inter'; ctx.textAlign = 'left'; ctx.fillText('Generator', 8, 16);
    ctx.fillStyle = '#00d4ff'; ctx.fillText('Discriminator', 8, 32);
  }
}
