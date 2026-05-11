import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StepCardComponent } from '../../../shared/components/step-card/step-card.component';
import { ImageUploadComponent, UploadResult } from '../../../shared/components/image-upload/image-upload.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';
import { CnnInferenceService } from '../../../core/services/cnn-inference.service';
import { CnnConvAnimationComponent } from '../animations/cnn-conv-animation.component';
import { MathTermComponent } from '../../../shared/components/math-term/math-term.component';
import { CnnPipelineVisualizationComponent } from '../cnn-pipeline-visualization/cnn-pipeline-visualization.component';

export interface CnnStep {
  stepNumber: number;
  title: string;
  beginnerText: string;
  expertText: string;
  whyItMatters: string;
  mathLatex?: string;
  mathLabel?: string;
}

@Component({
  selector: 'app-cnn-model-page',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    StepCardComponent, ImageUploadComponent,
    CodeSnippetComponent, CnnConvAnimationComponent, MathTermComponent,
    CnnPipelineVisualizationComponent,
  ],
  templateUrl: './cnn-model-page.component.html',
  styleUrl: './cnn-model-page.component.scss',
})
export class CnnModelPageComponent {
  readonly complexity = inject(ComplexityService);

  readonly steps: CnnStep[] = [
    {
      stepNumber: 1,
      title: 'Input — The Image as a Grid of Numbers',
      beginnerText: 'A digital image is just a grid of tiny colored squares called pixels. Each pixel has three values (Red, Green, Blue) between 0 and 255. The CNN starts by reading this grid.',
      expertText: 'Input tensor shape: (H × W × C) where C=3 for RGB. Values are typically normalised to [0,1] or [-1,1] before passing to the network.',
      whyItMatters: 'Everything the CNN learns is derived from these raw numbers — no handcrafted features needed.',
      mathLatex: '\\mathbf{X} \\in \\mathbb{R}^{H \\times W \\times C}, \\quad x_{h,w,c} \\in [0,1]',
      mathLabel: 'Input Tensor',
    },
    {
      stepNumber: 2,
      title: 'Convolution — Sliding a Filter Over the Image',
      beginnerText: 'Imagine a small magnifying glass (called a kernel or filter) that slides across the image. At each position it looks at a tiny patch and produces a single number — how strongly that pattern matches. This creates a "feature map" — a new image showing where that pattern appeared.',
      expertText: 'A 2D convolution computes the dot product of a K×K kernel W with each patch of the input, plus a bias: (I * W)[i,j] = Σ Σ I[i+m, j+n] · W[m,n] + b. Multiple filters (F) produce F feature maps, expanding depth.',
      whyItMatters: 'Convolution allows weight sharing — the same filter detects the same feature everywhere in the image, massively reducing parameters vs. a fully connected approach.',
      mathLatex: '(\\mathbf{I} * \\mathbf{W})[i,j] = \\sum_{m=0}^{K-1}\\sum_{n=0}^{K-1} \\mathbf{I}[i+m,\\,j+n]\\cdot\\mathbf{W}[m,n] + b',
      mathLabel: '2D Cross-Correlation',
    },
    {
      stepNumber: 3,
      title: 'ReLU — Switching Off Negatives',
      beginnerText: 'After convolution, we apply a simple rule: if a number is negative, replace it with zero. This is called ReLU (Rectified Linear Unit). It keeps positive signals and discards negative ones.',
      expertText: 'ReLU(x) = max(0, x). Introduces non-linearity without affecting positive values or gradient magnitude, making it preferred over sigmoid/tanh for deep networks (avoids vanishing gradients).',
      whyItMatters: 'Without non-linearity, stacking layers would just be one big linear function — unable to learn complex patterns.',
      mathLatex: '\\text{ReLU}(x) = \\max(0,\\, x) = \\begin{cases} x & x > 0 \\\\ 0 & x \\leq 0 \\end{cases}',
      mathLabel: 'ReLU Activation',
    },
    {
      stepNumber: 4,
      title: 'Pooling — Downsampling for Efficiency',
      beginnerText: 'Max Pooling shrinks the feature map by taking the largest value from each small region. This makes the representation smaller (faster) and more robust — small shifts in the image no longer matter.',
      expertText: 'Max pooling with a 2×2 window and stride 2 halves spatial dimensions: output[i,j] = max(input[2i:2i+2, 2j:2j+2]). Reduces spatial dimensions by 4× while preserving dominant activations.',
      whyItMatters: 'Pooling gives the network translation invariance — a cat shifted 3 pixels still looks like a cat to the next layer.',
      mathLatex: '\\text{MaxPool}_{2\\times2}:\\quad \\text{out}[i,j] = \\max_{r\\in\\{0,1\\},\\,c\\in\\{0,1\\}} \\text{in}[2i+r,\\;2j+c]',
      mathLabel: 'Max Pooling (2×2, stride 2)',
    },
    {
      stepNumber: 5,
      title: 'Deep Feature Hierarchy',
      beginnerText: 'We stack many conv + ReLU + pool blocks. Early layers detect edges and colours. Middle layers detect shapes (eyes, wheels). Deep layers detect whole objects (faces, cars).',
      expertText: 'Each layer\'s receptive field grows. After k pooling-by-2 steps, a neuron in layer k "sees" a 2^k × 2^k patch of the original image. Feature maps become more abstract but spatially smaller and channel-deeper.',
      whyItMatters: 'This hierarchical feature learning is what makes CNNs so powerful — they build complexity from simplicity.',
      mathLatex: '\\text{Receptive field after } k \\text{ pooling steps} = 2^k \\times 2^k',
      mathLabel: 'Receptive Field Growth',
    },
    {
      stepNumber: 6,
      title: 'Flatten + Fully Connected Layers',
      beginnerText: 'After the conv layers, the 3D feature maps are stretched into a long 1D vector. Then one or more fully connected layers (like a standard neural network) combine those features to reason about the whole image.',
      expertText: 'Flatten reshapes (H×W×C) → (H·W·C,). Dense layers apply W·x + b with learnable W ∈ ℝ^(out × in). Dropout (p≈0.5) is often applied here to prevent overfitting.',
      whyItMatters: 'Fully connected layers integrate spatial evidence gathered by conv layers into a global decision.',
      mathLatex: '\\mathbf{y} = \\mathbf{W}\\,\\text{flatten}(\\mathbf{X}) + \\mathbf{b}, \\quad \\mathbf{W} \\in \\mathbb{R}^{d_{\\text{out}} \\times (H \\cdot W \\cdot C)}',
      mathLabel: 'Dense Layer',
    },
    {
      stepNumber: 7,
      title: 'Softmax — Turning Scores into Probabilities',
      beginnerText: 'The final layer outputs one score per class (e.g., 1000 scores for ImageNet). Softmax converts those scores into probabilities that sum to 1. The highest probability is the prediction.',
      expertText: 'Softmax: P(class k) = exp(zₖ) / Σⱼ exp(zⱼ). Cross-entropy loss L = -Σ yₖ log(P(k)) is minimised during training via backpropagation + SGD/Adam.',
      whyItMatters: 'Probability outputs let us measure confidence and rank predictions — essential for real-world applications.',
      mathLatex: 'P(k) = \\frac{e^{z_k}}{\\displaystyle\\sum_{j=1}^{C} e^{z_j}}, \\qquad \\mathcal{L} = -\\sum_k y_k \\log P(k)',
      mathLabel: 'Softmax + Cross-Entropy Loss',
    },
  ];

  readonly codeTabs: CodeTab[] = [
    {
      label: 'Python (TensorFlow)',
      language: 'python',
      code: `import tensorflow as tf
from tensorflow import keras

model = keras.Sequential([
    # Block 1
    keras.layers.Conv2D(32, (3, 3), activation='relu', input_shape=(224, 224, 3)),
    keras.layers.MaxPooling2D((2, 2)),

    # Block 2
    keras.layers.Conv2D(64, (3, 3), activation='relu'),
    keras.layers.MaxPooling2D((2, 2)),

    # Block 3
    keras.layers.Conv2D(128, (3, 3), activation='relu'),
    keras.layers.MaxPooling2D((2, 2)),

    # Classifier head
    keras.layers.Flatten(),
    keras.layers.Dense(512, activation='relu'),
    keras.layers.Dropout(0.5),
    keras.layers.Dense(10, activation='softmax'),  # 10 classes
])

model.compile(
    optimizer='adam',
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

model.summary()`,
    },
    {
      label: 'Python (PyTorch)',
      language: 'python',
      code: `import torch
import torch.nn as nn

class CNN(nn.Module):
    def __init__(self, num_classes=10):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 32, kernel_size=3), nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Conv2d(32, 64, kernel_size=3), nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Conv2d(64, 128, kernel_size=3), nn.ReLU(),
            nn.MaxPool2d(2),
        )
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(128 * 26 * 26, 512), nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(512, num_classes),
        )

    def forward(self, x):
        return self.classifier(self.features(x))

model = CNN(num_classes=10)
print(model)`,
    },
    {
      label: 'Pseudocode',
      language: 'python',
      code: `# CNN Forward Pass — Pseudocode

input = load_image(224, 224, 3)     # H × W × Channels

# Feature extractor
for each conv_block:
    feature_map = convolve(input, kernel)  # slide filter over input
    feature_map = relu(feature_map)        # zero out negatives
    feature_map = max_pool(feature_map)    # halve spatial size
    input = feature_map

# Classifier
flat = flatten(feature_map)         # H×W×C → single vector
logits = dense(flat, units=512)
logits = relu(logits)
logits = dropout(logits, p=0.5)
output = softmax(dense(logits, units=num_classes))

predicted_class = argmax(output)`,
    },
  ];

  readonly inference = inject(CnnInferenceService);
  uploadResult: UploadResult | null = null;

  onFileSelected(result: UploadResult): void {
    this.uploadResult = result;
    this.inference.reset();
  }

  async onRun(result: UploadResult): Promise<void> {
    await this.inference.classify(result.dataUrl);
  }
}
