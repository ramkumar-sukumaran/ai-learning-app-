# AI Models Learning — User Manual

An interactive browser application that teaches five foundational AI/ML architectures through animated walkthroughs, live in-browser inference, interactive playgrounds, and KaTeX math tooltips.

---

## Quick Start

```bash
npm install
npx ng serve        # http://localhost:4200
```

Production build:

```bash
npx ng build --configuration production
# Output → dist/ai-learning-app/browser/
```

---

## Application Structure

```
/ ................................. Home — model card gallery
/models/cnn ....................... CNN — image classification
/models/rnn ....................... RNN / LSTM — sequence learning
/models/transformer ............... Transformer — self-attention
/models/gan ....................... GAN — generative adversarial networks
/models/autoencoder ............... Autoencoder — compression & reconstruction
/playground/cnn ................... CNN interactive playground
/playground/rnn ................... RNN interactive playground
/playground/transformer ........... Transformer interactive playground
/playground/gan ................... GAN interactive playground
/playground/autoencoder ........... Autoencoder interactive playground
```

---

## Feature Guide

### 1. Theme Toggle (Dark / Light)

The **sun/moon icon** in the top-right of the navigation bar switches between dark and light themes. Your preference is saved in `localStorage` and persists across browser sessions.

| Dark (default) | Light |
|---|---|
| Deep navy background | Off-white surface |
| Purple / cyan / green accents | Indigo / sky / emerald accents |

---

### 2. Complexity Mode (Beginner / Expert)

The **Beginner / Expert badge** in the navigation bar controls how much detail is shown throughout the app.

| Feature | Beginner (default) | Expert |
|---|---|---|
| Explanations | Plain-English only | Expert prose added below |
| Formula blocks | Hidden | KaTeX block rendered per step |
| Inline math terms | No underlines | Underlined — hover for tooltip |
| Code Examples | Hidden | Appears on all model pages |
| Live Code Preview | Hidden | Appears in all playgrounds |

Switch between modes at any time — the page updates instantly without a reload.

---

### 3. Step-by-Step Animations

Every model page has a **walkthrough section** with numbered step cards. Each card animates in as you scroll it into view:

- Cards start invisible (opacity 0) and slide up with a gentle scale — powered by **GSAP**
- Child elements (number badge, title, text, callout) stagger in 80 ms apart
- Users with `prefers-reduced-motion` enabled see cards appear instantly, no animation
- Each animation fires once per card; scrolling back does not repeat it

**Canvas animations per model:**

| Model page | Step | What animates |
|---|---|---|
| CNN | Step 2 — Convolution | 8×8 pixel grid with a 3×3 kernel sliding and highlighting matched patches |
| RNN | Step 2 — Hidden State | 7-token sequence with colour-coded memory bars that fill and fade per token |
| Transformer | Step 3 — Self-Attention | Bezier arc arcs between tokens, opacity weighted by attention score |
| Autoencoder | Step 2 — Encoder | 8→5→2→5→8 funnel diagram pulsing left-to-right through encoder then decoder |

---

### 4. Math on Hover (Expert Mode Only)

Switch to **Expert** mode to unlock KaTeX math features. Two types appear:

#### Formula Blocks

Every step card gains a purple-bordered formula block below the expert prose, showing the step's key equation rendered with KaTeX display mode. The block is labelled (e.g. "Scaled Dot-Product Attention").

Examples:

| Model | Step | Formula |
|---|---|---|
| CNN | Convolution | (I * W)[i,j] = ΣΣ I[i+m,j+n]·W[m,n] + b |
| CNN | Softmax | P(k) = exp(zₖ) / Σ exp(zⱼ) |
| RNN | Hidden State | hₜ = tanh(Wₕhₜ₋₁ + Wₓxₜ + b) |
| Transformer | Self-Attention | Attention(Q,K,V) = softmax(QKᵀ/√dₖ)V |
| GAN | Minimax | min_G max_D E[log D(x)] + E[log(1−D(G(z)))] |
| Autoencoder | VAE Loss | L = L_recon + β · KL(q(z|x) ‖ p(z)) |

#### Inline Hover Terms (CNN page)

Certain underlined terms in the CNN walkthrough show a tooltip on hover:

| Underlined term | Tooltip formula |
|---|---|
| stride | ⌊(W − K) / s⌋ + 1 |
| ReLU | ReLU(x) = max(0, x) |
| vanishing gradient | ∂L/∂x → 0 as layers grow |
| cross-entropy loss | L = −Σ yₖ log P(k) |
| gradient descent | θ ← θ − η ∇θL |

**Interacting with hover terms:**

1. Hover the underlined term → tooltip appears above
2. Click → tooltip stays **pinned** (persists when you move the mouse away)
3. Click again, or press `Escape` → tooltip dismisses

---

### 5. Image Upload & Live Inference

Available on the **CNN model page** (`/models/cnn`) and the **CNN playground** (`/playground/cnn`).

#### How to classify an image

1. Drag-and-drop a photo onto the upload zone, or click **Browse** to open the file picker
2. Accepted: JPG, PNG, WebP — maximum 10 MB
3. A thumbnail preview appears in the upload card
4. Click **Classify Image**
5. On the very first run the app downloads MobileNet v2 weights (~16 MB) — this is cached by the browser for all future classifications
6. Top-5 predicted labels appear with animated probability bars and confidence percentages

#### Inference states

| State | What you see |
|---|---|
| Idle | Placeholder prompt with image icon |
| Loading model | Spinner + "Loading MobileNet v2…" + cache note |
| Running | Spinner + "Classifying with webgl…" |
| Done | Top-5 labels with colour-coded confidence bars |
| Error | Warning icon + error message + hint |

#### Tips for best results

- Photos of everyday objects (animals, vehicles, food, furniture) work best with MobileNet
- Inference is GPU-accelerated via WebGL — no image leaves your device
- After the first run the model stays in memory; subsequent classifications are instant
- Chrome or Edge give the best WebGL performance

#### Common errors

| Error | Cause | Fix |
|---|---|---|
| "Failed to decode image" | Corrupt or unsupported file | Re-save the image in a standard format |
| No WebGL backend | Browser blocks WebGL | Try Chrome or Edge; check browser flags |
| File size error | Image over 10 MB | Resize the image before uploading |

---

### 6. Interactive Playgrounds

Each model has a playground at `/playground/<model-name>`.

#### Layout

```
┌─────────────────────────┬─────────────────────────────────────────┐
│  Parameter Sidebar      │  Canvas Animation                       │
│                         │                                         │
│  Slider: Kernel Size    │  [Live convolution / attention / etc.]  │
│  Slider: Stride         │                                         │
│  Dropdown: Pooling      │  Result Output                          │
│  Toggle: BatchNorm      │  "3 conv layers × 32 filters…"         │
│  …                      │                                         │
│  [Reset]  [Run ▶]       │  ── Expert mode only ──                 │
│                         │  Live Code Preview (updates live)       │
└─────────────────────────┴─────────────────────────────────────────┘
```

#### CNN Playground parameters

| Parameter | Range | What it controls |
|---|---|---|
| Kernel Size | 1 / 3 / 5 / 7 | Filter window — larger = wider receptive field per step |
| Stride | 1–3 | How many pixels the filter jumps each step |
| Pooling Type | Max / Avg / None | Downsampling strategy after each conv block |
| Conv Layers | 1–5 | Number of convolutional blocks in the network |
| Filters (1st layer) | 8–128 | Channel width — doubles per subsequent layer |
| Batch Normalization | On / Off | Whether BatchNorm is added after each conv |

The **Live Code Preview** (Expert mode) generates a Keras model definition that matches your exact parameters in real time.

The **Image upload section** runs real MobileNet v2 inference in the browser — same classifier as the model page.

#### Controls

- **Reset** — restores all sliders to their default values
- **Run ▶** — triggers inference (CNN) or shows a simulated accuracy label (other models)

---

### 7. Code Examples (Expert Mode Only)

Model pages show a **Code Examples** section below the walkthrough steps when Expert mode is active.

The CNN page has three tabs:

| Tab | Contents |
|---|---|
| Python (TensorFlow) | Keras `Sequential` model with `Conv2D`, `MaxPooling2D`, `Dense` |
| Python (PyTorch) | `nn.Module` class with `nn.Sequential` feature extractor + classifier |
| Pseudocode | Language-agnostic step-by-step walkthrough |

Each snippet supports:
- **Copy to clipboard** button (top right of panel)
- **Collapse / Expand** toggle to save vertical space

---

### 8. Navigation

#### Desktop nav bar

| Element | Action |
|---|---|
| App logo (left) | Returns to Home page |
| Model links | Direct links to each of the 5 model pages |
| Sun/moon icon | Toggles dark/light theme |
| Beginner/Expert badge | Toggles complexity level |

#### Mobile nav (≤ 768 px)

- Tap the **☰ hamburger** icon to open the model list
- Tap any model link — the menu closes automatically
- Tap outside the menu to dismiss it

#### Within model pages

| Element | Destination |
|---|---|
| "Open Playground →" button | That model's interactive playground |
| "← All Models" button | Home page |
| "Next Model →" card (bottom) | Next model in the learning sequence |

#### Recommended learning sequence

```
CNN  →  RNN / LSTM  →  Transformer  →  GAN  →  Autoencoder
```

---

## Accessibility

| Feature | Implementation |
|---|---|
| Skip navigation | Press Tab on any page to reveal a "Skip to main content" link |
| Keyboard focus | All interactive elements have visible focus rings (2px purple outline) |
| Canvas labels | All canvas elements have `aria-label` descriptions |
| Reduced motion | `prefers-reduced-motion: reduce` disables all GSAP and canvas animations |
| Theme contrast | Both dark and light themes meet WCAG AA contrast ratios |
| Math tooltips | Tab to focus an underlined term, Enter to pin, Escape to dismiss |

---

## Browser Compatibility

| Browser | ML Inference | Animations | Notes |
|---|---|---|---|
| Chrome 110+ | WebGL (GPU) | Full | Recommended |
| Edge 110+ | WebGL (GPU) | Full | |
| Firefox 110+ | WebGL (GPU) | Full | |
| Safari 16+ | CPU fallback | Full | WebGL partial support |
| Mobile Chrome | WebGL or CPU | Full | Responsive layout |
| Mobile Safari | CPU fallback | Full | |

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Angular (standalone, signals, esbuild) | 21 |
| Animations | GSAP + IntersectionObserver | 3.x |
| Canvas animations | HTML5 Canvas API | — |
| ML inference | TensorFlow.js + MobileNet v2 | 4.22 |
| Math rendering | KaTeX | 0.16 |
| Syntax highlighting | Prism.js | 1.30 |
| Styling | SCSS + CSS custom properties | — |
| Fonts | Inter + JetBrains Mono | via Google Fonts |

---

## Development Reference

### Project layout

```
src/
  app/
    core/services/          # ThemeService, ComplexityService, CnnInferenceService
    features/
      home/                 # Home page + hero canvas animation
      cnn/                  # CNN model page, playground, conv animation
      rnn/                  # RNN model page, playground, hidden-state animation
      transformer/          # Transformer model page, playground, attention animation
      gan/                  # GAN model page, playground
      autoencoder/          # Autoencoder model page, playground, funnel animation
    shared/components/
      nav-bar/              # Global navigation
      step-card/            # Animated walkthrough card with KaTeX support
      math-term/            # Inline hover tooltip with KaTeX rendering
      image-upload/         # Drag-and-drop image uploader
      code-snippet/         # Multi-tab code panel with Prism.js
      playground-param-panel/ # Slider/dropdown/toggle sidebar
  styles.scss               # Global design tokens (CSS custom properties)
```

### Design tokens (CSS custom properties)

```scss
/* Backgrounds */
--bg-primary, --bg-surface, --bg-card

/* Accent colours */
--accent-primary (#6c63ff), --accent-secondary (#00d4ff), --accent-success (#10f5a5)

/* Text */
--text-primary, --text-secondary, --text-muted

/* Spacing */
--space-xs (4px)  --space-sm (8px)  --space-md (16px)
--space-lg (24px) --space-xl (40px) --space-2xl (64px)

/* Radius */
--radius-sm (6px)  --radius-md (12px)  --radius-lg (20px)  --radius-full (9999px)
```

### Adding a new model

1. Create `src/app/features/<name>/` — model page component (`.ts`, `.html`, `.scss`) + optional animation component
2. Add a lazy route to `src/app/app.routes.ts`
3. Add the model card to `HomeComponent.models[]`
4. Add the nav link to `NavBarComponent.models[]`
5. Populate step data with `beginnerText`, `expertText`, `whyItMatters`, `mathLatex`, `mathLabel`

### TF.js browser import pattern

Avoid importing the full `@tensorflow/tfjs` bundle (it pulls in `@tensorflow/tfjs-data` → `safe-buffer` → `require('buffer')` which breaks esbuild). Use the minimal approach instead:

```typescript
await import('@tensorflow/tfjs-backend-webgl'); // registers GPU backend
await import('@tensorflow/tfjs-backend-cpu');   // registers CPU fallback
const tf = await import('@tensorflow/tfjs-core');
await tf.ready();
```
