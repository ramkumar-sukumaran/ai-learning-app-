import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  PlaygroundParamPanelComponent, Param
} from '../../../shared/components/playground-param-panel/playground-param-panel.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { CnnConvAnimationComponent } from '../animations/cnn-conv-animation.component';
import { ComplexityService } from '../../../core/services/complexity.service';
import { CnnInferenceService } from '../../../core/services/cnn-inference.service';
import { ImageUploadComponent, UploadResult } from '../../../shared/components/image-upload/image-upload.component';

@Component({
  selector: 'app-cnn-playground',
  standalone: true,
  imports: [CommonModule, RouterLink, PlaygroundParamPanelComponent, CodeSnippetComponent, CnnConvAnimationComponent, ImageUploadComponent],
  templateUrl: './cnn-playground.component.html',
  styleUrl: './cnn-playground.component.scss',
})
export class CnnPlaygroundComponent {
  readonly complexity = inject(ComplexityService);
  readonly inference = inject(CnnInferenceService);

  readonly params = signal<Param[]>([
    { type: 'slider', key: 'kernelSize',   label: 'Kernel Size',         min: 1, max: 7, step: 2, value: 3, unit: 'px' },
    { type: 'slider', key: 'stride',       label: 'Stride',              min: 1, max: 3, step: 1, value: 1 },
    { type: 'select', key: 'pooling',      label: 'Pooling Type',        options: [{ label: 'Max Pooling', value: 'max' }, { label: 'Avg Pooling', value: 'avg' }, { label: 'None', value: 'none' }], value: 'max' },
    { type: 'slider', key: 'convLayers',   label: 'Conv Layers',         min: 1, max: 5, step: 1, value: 3 },
    { type: 'slider', key: 'filters',      label: 'Filters (1st layer)', min: 8, max: 128, step: 8, value: 32 },
    { type: 'toggle', key: 'batchNorm',    label: 'Batch Normalization', value: false },
  ]);

  readonly running = signal(false);
  readonly outputLabel = signal('Upload an image below, then click Classify Image');
  uploadResult: UploadResult | null = null;

  get currentParams(): Record<string, unknown> {
    return Object.fromEntries(this.params().map(p => [p.key, p.value]));
  }

  get codeTabs(): CodeTab[] {
    const p = this.currentParams;
    return [{
      label: 'Python (TensorFlow)',
      language: 'python',
      code: `import tensorflow as tf

model = tf.keras.Sequential([
${Array.from({ length: p['convLayers'] as number }, (_, i) =>
  `    tf.keras.layers.Conv2D(${(p['filters'] as number) * Math.pow(2, i)}, (${p['kernelSize']}, ${p['kernelSize']}), strides=${p['stride']}, activation='relu'),
${p['batchNorm'] ? '    tf.keras.layers.BatchNormalization(),\n' : ''}${p['pooling'] !== 'none' ? `    tf.keras.layers.${p['pooling'] === 'max' ? 'MaxPooling2D' : 'AveragePooling2D'}((2, 2)),\n` : ''}`
).join('')}    tf.keras.layers.Flatten(),
    tf.keras.layers.Dense(512, activation='relu'),
    tf.keras.layers.Dropout(0.5),
    tf.keras.layers.Dense(10, activation='softmax'),
])`,
    }];
  }

  onParamChange(event: { key: string; value: unknown }): void {
    this.params.update(ps => ps.map(p => p.key === event.key ? { ...p, value: event.value } as Param : p));
  }

  onReset(): void {
    this.params.update(ps => ps.map(p => {
      const defaults: Record<string, unknown> = { kernelSize: 3, stride: 1, pooling: 'max', convLayers: 3, filters: 32, batchNorm: false };
      return { ...p, value: defaults[p.key] } as Param;
    }));
  }

  onFileSelected(result: UploadResult): void {
    this.uploadResult = result;
    this.inference.reset();
  }

  async onRun(): Promise<void> {
    if (this.uploadResult) {
      await this.inference.classify(this.uploadResult.dataUrl);
    } else {
      this.running.set(true);
      await new Promise(r => setTimeout(r, 1200));
      const p = this.currentParams;
      this.outputLabel.set(`${p['convLayers']} conv layers × ${p['filters']} filters — upload an image to classify`);
      this.running.set(false);
    }
  }
}
