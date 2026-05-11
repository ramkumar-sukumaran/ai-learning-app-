import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StepCardComponent } from '../../../shared/components/step-card/step-card.component';
import { CodeSnippetComponent, CodeTab } from '../../../shared/components/code-snippet/code-snippet.component';
import { ComplexityService } from '../../../core/services/complexity.service';
import { RnnHiddenStateAnimationComponent } from '../animations/rnn-hidden-state-animation.component';

@Component({
  selector: 'app-rnn-model-page',
  standalone: true,
  imports: [CommonModule, RouterLink, StepCardComponent, CodeSnippetComponent, RnnHiddenStateAnimationComponent],
  templateUrl: './rnn-model-page.component.html',
  styleUrl: './rnn-model-page.component.scss',
})
export class RnnModelPageComponent {
  readonly complexity = inject(ComplexityService);

  readonly steps = [
    {
      stepNumber: 1, title: 'Sequences — Input One Token at a Time',
      beginnerText: 'Unlike images which are processed all at once, sequences are fed one element at a time — one word, one character, one time step. The order matters: "cat sat" is different from "sat cat".',
      expertText: 'Input at time t: xₜ ∈ ℝᵈ. Sequence length T. The RNN processes x₁, x₂, …, xT sequentially, maintaining state across steps.',
      whyItMatters: 'Sequential processing lets the network model temporal and contextual dependencies — critical for language, audio, and sensor data.',
      mathLatex: 'x_t \\in \\mathbb{R}^d, \\quad t = 1, 2, \\ldots, T',
      mathLabel: 'Sequence Input',
    },
    {
      stepNumber: 2, title: 'Hidden State — The Network\'s Memory',
      beginnerText: 'At each step, the RNN produces a "hidden state" — a summary of everything it has seen so far. Think of it as short-term memory: it carries context from the past into the present step.',
      expertText: 'hₜ = tanh(Wₕhₜ₋₁ + Wₓxₜ + b). The hidden state hₜ is a fixed-size vector updated at every time step by combining the previous state hₜ₋₁ and current input xₜ.',
      whyItMatters: 'The hidden state is the RNN\'s entire "working memory" — it compresses the full history into a fixed-size vector.',
      mathLatex: 'h_t = \\tanh(W_h\\, h_{t-1} + W_x\\, x_t + b)',
      mathLabel: 'RNN Hidden State Update',
    },
    {
      stepNumber: 3, title: 'Vanishing Gradient — The Classic RNN Problem',
      beginnerText: 'For long sequences, the RNN "forgets" things from far back. This is because gradients shrink exponentially as they travel backwards through many time steps — like a signal fading over a long wire.',
      expertText: 'Gradient at step t: ∂L/∂h₀ = ∏ᵢ (∂hᵢ/∂hᵢ₋₁). Each factor is a Jacobian; if all eigenvalues < 1, the product → 0 (vanishing). If > 1, exploding gradients.',
      whyItMatters: 'This is why vanilla RNNs rarely work for sequences longer than ~20 steps — and why LSTM was invented.',
      mathLatex: '\\frac{\\partial \\mathcal{L}}{\\partial h_0} = \\prod_{t=1}^{T} \\frac{\\partial h_t}{\\partial h_{t-1}} \\xrightarrow{T \\to \\infty} 0',
      mathLabel: 'Vanishing Gradient (BPTT)',
    },
    {
      stepNumber: 4, title: 'LSTM — Gated Memory Cells',
      beginnerText: 'LSTM (Long Short-Term Memory) adds three "gates" — forget, input, and output — that decide what to remember, what to write, and what to reveal at each step. This solves the vanishing gradient problem.',
      expertText: 'fₜ = σ(Wf·[hₜ₋₁,xₜ]+bf) | iₜ = σ(Wi·[hₜ₋₁,xₜ]+bi) | c̃ₜ = tanh(Wc·[hₜ₋₁,xₜ]+bc) | cₜ = fₜ⊙cₜ₋₁+iₜ⊙c̃ₜ | oₜ = σ(Wo·[hₜ₋₁,xₜ]+bo) | hₜ = oₜ⊙tanh(cₜ)',
      whyItMatters: 'The cell state cₜ acts as a "conveyor belt" — gradients can flow through it largely unchanged, enabling learning over hundreds of steps.',
      mathLatex: 'c_t = f_t \\odot c_{t-1} + i_t \\odot \\tilde{c}_t, \\qquad h_t = o_t \\odot \\tanh(c_t)',
      mathLabel: 'LSTM Cell & Hidden State',
    },
    {
      stepNumber: 5, title: 'Output — Prediction at Every Step',
      beginnerText: 'At each time step, the RNN can produce an output — a prediction. For language models this is the probability of the next word. For classification it is only the final output that matters.',
      expertText: 'yₜ = softmax(Wyₜhₜ + by). Many-to-one: final hT only. Many-to-many: output at every t. Output shape depends on the task.',
      whyItMatters: 'The flexibility of when to output makes RNNs useful for translation, text generation, classification, and time-series forecasting.',
      mathLatex: 'y_t = \\text{softmax}(W_y\\, h_t + b_y)',
      mathLabel: 'Output Projection',
    },
  ];

  readonly codeTabs: CodeTab[] = [{
    label: 'Python (TensorFlow)',
    language: 'python',
    code: `import tensorflow as tf

model = tf.keras.Sequential([
    tf.keras.layers.Embedding(vocab_size, 128),
    tf.keras.layers.LSTM(256, return_sequences=True),
    tf.keras.layers.LSTM(128),
    tf.keras.layers.Dense(vocab_size, activation='softmax'),
])

model.compile(
    optimizer='adam',
    loss='sparse_categorical_crossentropy',
)`,
  }];
}
