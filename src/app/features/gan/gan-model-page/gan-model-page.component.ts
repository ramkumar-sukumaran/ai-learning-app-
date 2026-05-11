import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StepCardComponent } from '../../../shared/components/step-card/step-card.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';

@Component({
  selector: 'app-gan-model-page',
  standalone: true,
  imports: [CommonModule, RouterLink, StepCardComponent, CodeSnippetComponent],
  templateUrl: './gan-model-page.component.html',
  styleUrl: './gan-model-page.component.scss',
})
export class GanModelPageComponent {
  readonly complexity = inject(ComplexityService);

  readonly steps = [
    {
      stepNumber: 1, title: 'The Two-Player Setup',
      beginnerText: 'A GAN has two networks: a Generator (the forger) that creates fake images, and a Discriminator (the detective) that tries to tell real from fake. They compete and both improve.',
      expertText: 'Minimax game: min_G max_D V(D,G) = E[log D(x)] + E[log(1 - D(G(z)))]. G tries to minimize; D tries to maximize the objective.',
      whyItMatters: 'Adversarial training drives both networks to improve without any labelled data — only real samples are needed.',
      mathLatex: '\\min_G \\max_D\\; \\mathbb{E}_{x}[\\log D(x)] + \\mathbb{E}_{z}[\\log(1 - D(G(z)))]',
      mathLabel: 'Minimax Objective',
    },
    {
      stepNumber: 2, title: 'Generator — Noise to Image',
      beginnerText: 'The Generator starts with a vector of random numbers (noise) and passes it through layers of upsampling and convolutions — growing the noise into a realistic-looking image.',
      expertText: 'G: z ∈ ℝⁿ → x̂ ∈ ℝ^(H×W×C). In DCGAN, transposed convolutions upsample 4×4 → 8×8 → ... → 128×128. z ~ 𝒩(0,I).',
      whyItMatters: 'The Generator learns the data distribution implicitly through the adversarial signal — no explicit density estimation.',
      mathLatex: 'G: z \\sim \\mathcal{N}(0, I) \\;\\longrightarrow\\; \\hat{x} \\in \\mathbb{R}^{H \\times W \\times C}',
      mathLabel: 'Generator Mapping',
    },
    {
      stepNumber: 3, title: 'Discriminator — Real vs. Fake',
      beginnerText: 'The Discriminator receives images — some real (from your dataset), some fake (from the Generator) — and outputs a probability: how likely is this image to be real?',
      expertText: 'D: x ∈ ℝ^(H×W×C) → p ∈ [0,1]. Uses convolutional layers with Leaky ReLU and no pooling (stride=2 convolutions). Final layer: Sigmoid for probability.',
      whyItMatters: 'The Discriminator provides the training signal for the Generator — it is both judge and teacher.',
      mathLatex: 'D: x \\in \\mathbb{R}^{H \\times W \\times C} \\to p \\in [0,1], \\quad p = \\sigma(\\text{ConvNet}(x))',
      mathLabel: 'Discriminator Output',
    },
    {
      stepNumber: 4, title: 'Training Loop — Adversarial Updates',
      beginnerText: 'Training alternates: first train the Discriminator (make it better at spotting fakes), then train the Generator (make it fool the Discriminator). This pushes both networks to improve over thousands of iterations.',
      expertText: 'Step 1: Update D to maximise log D(x) + log(1-D(G(z))). Step 2: Freeze D, update G to minimise log(1-D(G(z))) [or equivalently maximise log D(G(z))].',
      whyItMatters: 'Without alternating updates, one network quickly dominates and training collapses.',
      mathLatex: '\\mathcal{L}_G = -\\mathbb{E}_z[\\log D(G(z))], \\qquad \\mathcal{L}_D = -\\mathbb{E}_x[\\log D(x)] - \\mathbb{E}_z[\\log(1-D(G(z)))]',
      mathLabel: 'Generator & Discriminator Losses',
    },
    {
      stepNumber: 5, title: 'Mode Collapse — What Can Go Wrong',
      beginnerText: 'Sometimes the Generator finds one type of image that always fools the Discriminator and just produces that over and over — "mode collapse". Solutions include Wasserstein loss and gradient penalty.',
      expertText: 'Wasserstein GAN: replace log D with critic W(Pᵣ,Pᵍ) ≈ E[f(x)] - E[f(G(z))], with f being 1-Lipschitz. WGAN-GP adds λE[(||∇f(x̂)||₂-1)²] to enforce the Lipschitz constraint.',
      whyItMatters: 'Mode collapse is the most common GAN failure — training metrics alone won\'t catch it; you must inspect generated samples.',
      mathLatex: 'W(P_r, P_g) = \\sup_{\\|f\\|_L \\leq 1} \\mathbb{E}_{x \\sim P_r}[f(x)] - \\mathbb{E}_{x \\sim P_g}[f(x)]',
      mathLabel: 'Wasserstein Distance (WGAN)',
    },
  ];

  readonly codeTabs: CodeTab[] = [{
    label: 'Python (TensorFlow)', language: 'python',
    code: `import tensorflow as tf

# Generator
def build_generator(latent_dim=100):
    return tf.keras.Sequential([
        tf.keras.layers.Dense(4*4*256, use_bias=False, input_shape=(latent_dim,)),
        tf.keras.layers.Reshape((4, 4, 256)),
        tf.keras.layers.Conv2DTranspose(128, 4, strides=2, padding='same', activation='relu'),
        tf.keras.layers.Conv2DTranspose(64,  4, strides=2, padding='same', activation='relu'),
        tf.keras.layers.Conv2DTranspose(3,   4, strides=2, padding='same', activation='tanh'),
    ])

# Discriminator
def build_discriminator():
    return tf.keras.Sequential([
        tf.keras.layers.Conv2D(64,  4, strides=2, padding='same', input_shape=(32,32,3)),
        tf.keras.layers.LeakyReLU(0.2),
        tf.keras.layers.Conv2D(128, 4, strides=2, padding='same'),
        tf.keras.layers.LeakyReLU(0.2),
        tf.keras.layers.Flatten(),
        tf.keras.layers.Dense(1, activation='sigmoid'),
    ])`,
  }];
}
