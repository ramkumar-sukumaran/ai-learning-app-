import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StepCardComponent } from '../../../shared/components/step-card/step-card.component';
import { ImageUploadComponent, UploadResult } from '../../../shared/components/image-upload/image-upload.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';
import { AutoencoderFunnelAnimationComponent } from '../animations/autoencoder-funnel-animation.component';

@Component({
  selector: 'app-autoencoder-model-page',
  standalone: true,
  imports: [CommonModule, RouterLink, StepCardComponent, ImageUploadComponent, CodeSnippetComponent, AutoencoderFunnelAnimationComponent],
  templateUrl: './autoencoder-model-page.component.html',
  styleUrl: './autoencoder-model-page.component.scss',
})
export class AutoencoderModelPageComponent {
  readonly complexity = inject(ComplexityService);

  uploadResult: UploadResult | null = null;
  reconstructed: string | null = null;
  inferring = false;

  readonly steps = [
    {
      stepNumber: 1, title: 'Input — The Image to Compress',
      beginnerText: 'We feed the original image into the autoencoder. The goal is to compress it into a tiny representation and then reconstruct it as faithfully as possible.',
      expertText: 'Input x ∈ ℝ^(H×W×C). The autoencoder learns a function f: x → x̂ such that x̂ ≈ x, passing through a low-dimensional bottleneck.',
      whyItMatters: 'By forcing information through a narrow bottleneck, the model must learn the most important features of the data.',
      mathLatex: 'x \\in \\mathbb{R}^{H \\times W \\times C}, \\qquad \\hat{x} = f_{\\text{dec}}(f_{\\text{enc}}(x)) \\approx x',
      mathLabel: 'Autoencoder Identity',
    },
    {
      stepNumber: 2, title: 'Encoder — Compressing to a Latent Vector',
      beginnerText: 'The encoder is a series of shrinking layers — like a funnel. It progressively reduces the size of the data until it reaches the bottleneck: a tiny vector that represents the entire image in a compact form.',
      expertText: 'Encoder: z = f_enc(x) = σ(W_L·...·σ(W₁x + b₁)...+ bL). z ∈ ℝᵈ where d << H·W·C. Uses convolutions + max-pool for images.',
      whyItMatters: 'The latent vector z captures the essential structure of the image in a dimensionally-compressed form.',
      mathLatex: 'z = f_{\\text{enc}}(x) \\in \\mathbb{R}^d, \\qquad d \\ll H \\cdot W \\cdot C',
      mathLabel: 'Encoder Bottleneck',
    },
    {
      stepNumber: 3, title: 'Latent Space — The Compressed Representation',
      beginnerText: 'The bottleneck vector is called the latent code. It is like a highly compressed ZIP file of the image. Similar images have similar latent codes — so you can find nearest neighbours or interpolate between images in this space.',
      expertText: 'In a well-trained autoencoder, the latent space is structured: interpolating z₁ → z₂ produces valid intermediate reconstructions. VAE makes this explicit by learning z ~ 𝒩(μ,σ²).',
      whyItMatters: 'The latent space is where the magic happens — it enables generation, compression, anomaly detection, and clustering.',
      mathLatex: 'z_{\\text{interp}} = (1-\\lambda)\\,z_1 + \\lambda\\,z_2, \\quad \\lambda \\in [0,1]',
      mathLabel: 'Latent Space Interpolation',
    },
    {
      stepNumber: 4, title: 'Decoder — Reconstructing the Image',
      beginnerText: 'The decoder mirrors the encoder — it takes the small latent vector and expands it back to the original image size using transposed convolutions (upsampling). The output is the reconstructed image.',
      expertText: 'Decoder: x̂ = f_dec(z) ∈ ℝ^(H×W×C). Uses Conv2DTranspose (or nearest-neighbour upsampling + Conv) to expand spatial dimensions. Final activation: Sigmoid for [0,1] outputs.',
      whyItMatters: 'The decoder\'s ability to reconstruct is the proof that the latent code retained useful information.',
      mathLatex: '\\hat{x} = f_{\\text{dec}}(z) = \\sigma\\bigl(\\text{ConvTranspose} \\circ \\cdots \\circ \\text{ConvTranspose}(z)\\bigr)',
      mathLabel: 'Decoder Reconstruction',
    },
    {
      stepNumber: 5, title: 'Reconstruction Loss — Measuring Error',
      beginnerText: 'The model is trained to minimise the difference between the input image and the reconstruction. We measure this with MSE — the average squared difference per pixel.',
      expertText: 'L_recon = ||x - x̂||²₂ = (1/N)Σᵢ(xᵢ - x̂ᵢ)². For VAE: L = L_recon + β·KL(q(z|x)||p(z)) where KL divergence forces z toward 𝒩(0,I).',
      whyItMatters: 'A lower reconstruction loss means the autoencoder preserved more information through the bottleneck.',
      mathLatex: '\\mathcal{L}_{\\text{recon}} = \\|x - \\hat{x}\\|_2^2, \\qquad \\mathcal{L}_{\\text{VAE}} = \\mathcal{L}_{\\text{recon}} + \\beta\\,D_{\\text{KL}}\\bigl(q(z|x) \\,\\|\\, p(z)\\bigr)',
      mathLabel: 'MSE Loss + VAE ELBO',
    },
  ];

  readonly codeTabs: CodeTab[] = [{
    label: 'Python (TensorFlow)', language: 'python',
    code: `import tensorflow as tf

# Encoder
encoder_input = tf.keras.Input((28, 28, 1))
x = tf.keras.layers.Conv2D(32, 3, activation='relu', padding='same')(encoder_input)
x = tf.keras.layers.MaxPooling2D()(x)
x = tf.keras.layers.Conv2D(16, 3, activation='relu', padding='same')(x)
x = tf.keras.layers.MaxPooling2D()(x)
x = tf.keras.layers.Flatten()(x)
latent = tf.keras.layers.Dense(32)(x)  # 32-dim latent space

# Decoder
x = tf.keras.layers.Dense(7*7*16, activation='relu')(latent)
x = tf.keras.layers.Reshape((7, 7, 16))(x)
x = tf.keras.layers.Conv2DTranspose(16, 3, strides=2, activation='relu', padding='same')(x)
x = tf.keras.layers.Conv2DTranspose(32, 3, strides=2, activation='relu', padding='same')(x)
output = tf.keras.layers.Conv2D(1, 3, activation='sigmoid', padding='same')(x)

autoencoder = tf.keras.Model(encoder_input, output)
autoencoder.compile(optimizer='adam', loss='mse')`,
  }];

  onFileSelected(result: UploadResult): void {
    this.uploadResult = result;
    this.reconstructed = null;
  }

  async onRun(result: UploadResult): Promise<void> {
    this.inferring = true;
    await new Promise(r => setTimeout(r, 2000));
    // Placeholder — real TF.js autoencoder wired in Step 12
    this.reconstructed = result.dataUrl;
    this.inferring = false;
  }
}
