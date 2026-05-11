import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StepCardComponent } from '../../../shared/components/step-card/step-card.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';
import { AttentionAnimationComponent } from '../animations/attention-animation.component';

@Component({
  selector: 'app-transformer-model-page',
  standalone: true,
  imports: [CommonModule, RouterLink, StepCardComponent, CodeSnippetComponent, AttentionAnimationComponent],
  templateUrl: './transformer-model-page.component.html',
  styleUrl: './transformer-model-page.component.scss',
})
export class TransformerModelPageComponent {
  readonly complexity = inject(ComplexityService);

  readonly steps = [
    {
      stepNumber: 1, title: 'Tokenization — Text as Numbers',
      beginnerText: 'The first step is to split text into tokens (words or sub-words) and convert each to a number (token ID). "The cat sat" might become [123, 456, 789].',
      expertText: 'Token embeddings: xₜ = E[tokenₜ] ∈ ℝᵈ where E ∈ ℝ^(V×d) is the learned embedding matrix. Vocabulary size V, embedding dimension d (typically 512–1024).',
      whyItMatters: 'Embedding converts discrete tokens into continuous vectors the model can do math on.',
      mathLatex: 'x_t = E[\\text{token}_t] \\in \\mathbb{R}^d, \\quad E \\in \\mathbb{R}^{V \\times d}',
      mathLabel: 'Token Embedding',
    },
    {
      stepNumber: 2, title: 'Positional Encoding — Injecting Order',
      beginnerText: 'Unlike RNNs, the Transformer processes all tokens simultaneously. To tell it about word order, we add a positional signal — a unique pattern added to each token\'s vector.',
      expertText: 'PE(pos, 2i) = sin(pos/10000^(2i/d)), PE(pos, 2i+1) = cos(pos/10000^(2i/d)). Sine/cosine waves at exponentially decreasing frequencies allow the model to generalise to unseen sequence lengths.',
      whyItMatters: 'Without positional encoding, "dog bites man" and "man bites dog" would look identical to the Transformer.',
      mathLatex: 'PE_{(pos,\\,2i)} = \\sin\\!\\left(\\frac{pos}{10000^{2i/d}}\\right), \\quad PE_{(pos,\\,2i+1)} = \\cos\\!\\left(\\frac{pos}{10000^{2i/d}}\\right)',
      mathLabel: 'Sinusoidal Positional Encoding',
    },
    {
      stepNumber: 3, title: 'Self-Attention — Every Token Looks at Every Other',
      beginnerText: 'This is the key innovation. Each word decides how much to "attend to" (pay attention to) every other word in the sentence. "The bank" attends more to "river" in "river bank" than "money bank".',
      expertText: 'Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V. Q=XWQ, K=XWK, V=XWV. Scaling by √dₖ prevents dot products from getting too large in high dimensions.',
      whyItMatters: 'Self-attention captures arbitrary long-range dependencies in a single layer — no vanishing gradients, no sequential bottleneck.',
      mathLatex: '\\text{Attention}(Q,K,V) = \\text{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V',
      mathLabel: 'Scaled Dot-Product Attention',
    },
    {
      stepNumber: 4, title: 'Multi-Head Attention — Parallel Perspectives',
      beginnerText: 'Instead of one attention computation, we run it h times in parallel with different learned projections. Each "head" focuses on different kinds of relationships — syntactic, semantic, positional.',
      expertText: 'MultiHead(Q,K,V) = Concat(head₁,...,headₕ)Wᴼ where headᵢ = Attention(QWᵢQ, KWᵢK, VWᵢV). Each head has dimension dₖ = d/h.',
      whyItMatters: 'Multiple heads let the model simultaneously attend to different aspects of the same context — essential for complex language understanding.',
      mathLatex: '\\text{MultiHead}(Q,K,V) = \\text{Concat}(\\text{head}_1,\\ldots,\\text{head}_h)\\,W^O, \\quad d_k = d/h',
      mathLabel: 'Multi-Head Attention',
    },
    {
      stepNumber: 5, title: 'Feed-Forward + Layer Norm',
      beginnerText: 'After attention, each token passes through a small 2-layer neural network independently. Layer Normalization and a residual (skip) connection stabilise training.',
      expertText: 'FFN(x) = max(0, xW₁+b₁)W₂+b₂. Residual: x + sublayer(x). LayerNorm(x + sublayer(x)) normalises across the feature dimension d, not the batch.',
      whyItMatters: 'Residual connections allow gradients to flow directly through the network, enabling very deep models (GPT-3: 96 layers).',
      mathLatex: '\\text{FFN}(x) = \\max(0,\\, xW_1 + b_1)\\,W_2 + b_2, \\quad \\text{output} = \\text{LayerNorm}(x + \\text{sublayer}(x))',
      mathLabel: 'FFN + Residual + LayerNorm',
    },
  ];

  readonly codeTabs: CodeTab[] = [{
    label: 'Python (TensorFlow)',
    language: 'python',
    code: `import tensorflow as tf

# Scaled dot-product attention
def scaled_dot_product_attention(q, k, v):
    d_k = tf.cast(tf.shape(k)[-1], tf.float32)
    scores = tf.matmul(q, k, transpose_b=True) / tf.math.sqrt(d_k)
    weights = tf.nn.softmax(scores, axis=-1)
    return tf.matmul(weights, v), weights

# Simple Transformer block
class TransformerBlock(tf.keras.layers.Layer):
    def __init__(self, d_model, num_heads, dff):
        super().__init__()
        self.mha = tf.keras.layers.MultiHeadAttention(num_heads, d_model // num_heads)
        self.ffn = tf.keras.Sequential([
            tf.keras.layers.Dense(dff, activation='relu'),
            tf.keras.layers.Dense(d_model),
        ])
        self.norm1 = tf.keras.layers.LayerNormalization()
        self.norm2 = tf.keras.layers.LayerNormalization()

    def call(self, x):
        attn = self.mha(x, x)
        x = self.norm1(x + attn)
        ffn = self.ffn(x)
        return self.norm2(x + ffn)`,
  }];
}
