import {
  Component, Input, OnChanges, OnDestroy,
  SimpleChanges, QueryList, ViewChildren, ElementRef, NgZone, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Prediction } from '../../../core/services/cnn-inference.service';

/** Pre-baked offscreen canvases from computed pixel data — created once per image. */
interface PixelCache {
  grayCanvas:       HTMLCanvasElement;
  edgesCanvas:      HTMLCanvasElement;
  edgesXCanvas:     HTMLCanvasElement;
  edgesXColorCanvas:HTMLCanvasElement;
  edgesYCanvas:     HTMLCanvasElement;
  blurredCanvas:    HTMLCanvasElement;
  reluCanvas:       HTMLCanvasElement;
  pooledCanvas:     HTMLCanvasElement;
  pooled255:        Uint8Array;
  edgesX:           Float32Array;
  relu:             Float32Array;
  pooled:           Float32Array;
  SZ:               number;
}

@Component({
  selector: 'app-cnn-pipeline-visualization',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cnn-pipeline-visualization.component.html',
  styleUrl: './cnn-pipeline-visualization.component.scss',
})
export class CnnPipelineVisualizationComponent implements OnChanges, OnDestroy {
  @Input() imageDataUrl = '';
  @Input() predictions: Prediction[] = [];

  @ViewChildren('pipeCanvas') canvasRefs!: QueryList<ElementRef<HTMLCanvasElement>>;

  private readonly zone = inject(NgZone);
  private cancelFns: (() => void)[] = [];
  private step7Cancel: (() => void) | null = null;
  private img: HTMLImageElement | null = null;
  private cache: PixelCache | null = null;

  readonly stepMeta = [
    { n: 1, name: 'Input',         desc: 'Raw pixels  H × W × 3' },
    { n: 2, name: 'Convolution',   desc: 'Kernel slides → feature map' },
    { n: 3, name: 'ReLU',          desc: 'Negative activations → 0' },
    { n: 4, name: 'Max Pooling',   desc: '2×2 window → keep maximum' },
    { n: 5, name: 'Feature Maps',  desc: 'Multiple filter outputs' },
    { n: 6, name: 'Flatten',       desc: '2D grid → 1D vector' },
    { n: 7, name: 'Softmax',       desc: 'Class probabilities' },
  ];

  ngOnChanges(c: SimpleChanges): void {
    if (c['imageDataUrl'] && this.imageDataUrl) {
      this.stopAll();
      this.run();
    }
    if (c['predictions'] && this.predictions.length) {
      this.refreshStep7();
    }
  }

  ngOnDestroy(): void { this.stopAll(); }

  // ── Lifecycle helpers ───────────────────────────────────────────────────────

  private stopAll(): void {
    this.cancelFns.forEach(f => f());
    this.cancelFns = [];
    this.step7Cancel?.();
    this.step7Cancel = null;
  }

  private async run(): Promise<void> {
    this.img = await this.loadImg(this.imageDataUrl);
    this.cache = this.buildCache(this.img);
    // Let Angular render the 7 canvas elements first
    setTimeout(() => this.zone.runOutsideAngular(() => this.drawAll()), 80);
  }

  private refreshStep7(): void {
    setTimeout(() => {
      const el = this.canvasRefs.get(6);
      if (el) this.zone.runOutsideAngular(() => this.drawStep7(el.nativeElement));
    }, 80);
  }

  // ── Pre-computation ─────────────────────────────────────────────────────────

  private buildCache(img: HTMLImageElement): PixelCache {
    const SZ = 64;
    const rgba = this.readPixels(img, SZ, SZ);

    // Grayscale [0,1]
    const gray = new Float32Array(SZ * SZ);
    for (let i = 0; i < SZ * SZ; i++) {
      gray[i] = (rgba[i*4]*0.299 + rgba[i*4+1]*0.587 + rgba[i*4+2]*0.114) / 255;
    }

    const SOBEL_X = [[-1,0,1],[-2,0,2],[-1,0,1]];
    const SOBEL_Y = [[-1,-2,-1],[0,0,0],[1,2,1]];
    const BLUR    = [[1/9,1/9,1/9],[1/9,1/9,1/9],[1/9,1/9,1/9]];

    const edgesX  = this.conv(gray, SZ, SOBEL_X);
    const edgesY  = this.conv(gray, SZ, SOBEL_Y);
    const blurred = this.conv(gray, SZ, BLUR);

    const edges = new Float32Array(SZ * SZ);
    for (let i = 0; i < SZ * SZ; i++) {
      edges[i] = Math.sqrt(edgesX[i]**2 + edgesY[i]**2);
    }

    const relu = new Float32Array(SZ * SZ);
    for (let i = 0; i < SZ * SZ; i++) relu[i] = Math.max(0, edgesX[i]);

    const PS = SZ >> 1;
    const pooled = new Float32Array(PS * PS);
    for (let y = 0; y < PS; y++) {
      for (let x = 0; x < PS; x++) {
        pooled[y*PS+x] = Math.max(
          relu[(y*2)*SZ+x*2],   relu[(y*2)*SZ+x*2+1],
          relu[(y*2+1)*SZ+x*2], relu[(y*2+1)*SZ+x*2+1]
        );
      }
    }

    // Normalise pooled to 0–255
    let pmin = Infinity, pmax = -Infinity;
    for (let i = 0; i < pooled.length; i++) { pmin = Math.min(pmin, pooled[i]); pmax = Math.max(pmax, pooled[i]); }
    const pooled255 = new Uint8Array(pooled.length);
    for (let i = 0; i < pooled.length; i++) {
      pooled255[i] = Math.round(((pooled[i] - pmin) / ((pmax - pmin) || 1)) * 255);
    }

    return {
      grayCanvas:        this.floatToCanvas(gray,    SZ, SZ, 'gray'),
      edgesCanvas:       this.floatToCanvas(edges,   SZ, SZ, 'gray'),
      edgesXCanvas:      this.floatToCanvas(edgesX,  SZ, SZ, 'gray'),
      edgesXColorCanvas: this.floatToCanvas(edgesX,  SZ, SZ, 'signed'),
      edgesYCanvas:      this.floatToCanvas(edgesY,  SZ, SZ, 'gray'),
      blurredCanvas:     this.floatToCanvas(blurred, SZ, SZ, 'gray'),
      reluCanvas:        this.floatToCanvas(relu,    SZ, SZ, 'gray'),
      pooledCanvas:      this.floatToCanvas(pooled,  PS, PS, 'gray'),
      pooled255, edgesX, relu, pooled, SZ,
    };
  }

  // ── Dispatch all steps ──────────────────────────────────────────────────────

  private drawAll(): void {
    const els = this.canvasRefs.toArray().map(r => r.nativeElement);
    if (els.length < 7 || !this.cache) return;
    this.drawStep1(els[0]);
    this.drawStep2(els[1]);
    this.drawStep3(els[2]);
    this.drawStep4(els[3]);
    this.drawStep5(els[4]);
    this.drawStep6(els[5]);
    this.drawStep7(els[6]);
  }

  // ── Step 1 — Input: scan line + pixel grid ──────────────────────────────────

  private drawStep1(canvas: HTMLCanvasElement): void {
    const ctx = this.initCtx(canvas);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const imgW = Math.round(W * 0.58);
    const GRID = 8, gx0 = imgW + 6, gw = W - gx0 - 2;
    const cw = gw / GRID, ch = H / GRID;
    let frame = 0;

    this.loop(() => {
      ctx.clearRect(0, 0, W, H);

      // Original image
      if (this.img) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.img, 0, 0, imgW, H);
      }

      // Scan line sweeping left→right
      const sx = (frame * 1.4) % imgW;
      ctx.fillStyle = 'rgba(108,99,255,0.18)';
      ctx.fillRect(sx - 8, 0, 8, H);
      ctx.strokeStyle = 'rgba(108,99,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke();

      // 8×8 pixel sample grid (top-left of grayscale)
      const SZ = this.cache!.SZ;
      const rawGray = this.cache!.grayCanvas;
      for (let gy = 0; gy < GRID; gy++) {
        for (let gx = 0; gx < GRID; gx++) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(rawGray, gx, gy, 1, 1, gx0 + gx*cw, gy*ch, cw-1, ch-1);
        }
      }

      // Pixel grid lines
      ctx.strokeStyle = 'rgba(108,99,255,0.35)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= GRID; i++) {
        ctx.beginPath(); ctx.moveTo(gx0 + i*cw, 0); ctx.lineTo(gx0 + i*cw, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gx0, i*ch);    ctx.lineTo(gx0 + gw, i*ch); ctx.stroke();
      }

      // Label
      ctx.fillStyle = 'rgba(108,99,255,0.85)';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('8×8 sample', gx0 + 1, H - 2);

      frame++;
    });
  }

  // ── Step 2 — Convolution: kernel sliding over grayscale → edge map ──────────

  private drawStep2(canvas: HTMLCanvasElement): void {
    const ctx = this.initCtx(canvas);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const hw = Math.floor((W - 6) / 2);
    const SCAN = 18;
    let kx = 0, ky = 0, fc = 0;

    this.loop(() => {
      ctx.clearRect(0, 0, W, H);

      // Left: grayscale
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.cache!.grayCanvas, 0, 0, hw, H);
      // Right: edge magnitude
      ctx.drawImage(this.cache!.edgesCanvas, hw + 6, 0, hw, H);

      // Separator
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hw+3, 0); ctx.lineTo(hw+3, H); ctx.stroke();

      // Arrow
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '12px sans-serif';
      ctx.fillText('→', hw - 3, H/2 + 5);

      // 3×3 kernel box on left
      const SZ = this.cache!.SZ;
      const px = (kx / SZ) * hw, py = (ky / SZ) * H;
      const pw = (3 / SZ) * hw,  ph = (3 / SZ) * H;
      ctx.strokeStyle = '#6c63ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = 'rgba(108,99,255,0.25)';
      ctx.fillRect(px, py, pw, ph);

      // Kernel center dot
      ctx.fillStyle = '#6c63ff';
      ctx.beginPath();
      ctx.arc(px + pw/2, py + ph/2, Math.max(2, pw/4), 0, Math.PI*2);
      ctx.fill();

      // Corresponding result pixel on right
      const rpx = hw + 6 + (kx / SZ) * hw;
      const rpy = (ky / SZ) * H;
      ctx.strokeStyle = '#00d4ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rpx, rpy, Math.max(2, hw/SZ), Math.max(2, H/SZ));

      // Labels
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '8px monospace';
      ctx.fillText('Grayscale', 2, H - 2);
      ctx.fillText('Edge Map', hw + 8, H - 2);

      fc++;
      if (fc % 2 === 0) {
        kx++;
        if (kx >= SCAN - 2) { kx = 0; ky = (ky + 1) % (SCAN - 2); }
      }
    });
  }

  // ── Step 3 — ReLU: sweep reveal before→after ────────────────────────────────

  private drawStep3(canvas: HTMLCanvasElement): void {
    const ctx = this.initCtx(canvas);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    let revealX = 0, growing = true;

    this.loop(() => {
      ctx.clearRect(0, 0, W, H);

      // Base: before ReLU (signed colour map — purple=positive, orange=negative)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.cache!.edgesXColorCanvas, 0, 0, W, H);

      // Reveal layer: after ReLU (grayscale, positives only)
      if (revealX > 0) {
        ctx.save();
        ctx.beginPath(); ctx.rect(W - revealX, 0, revealX, H); ctx.clip();
        ctx.drawImage(this.cache!.reluCanvas, 0, 0, W, H);
        ctx.restore();
      }

      // Reveal sweep line
      const lx = W - revealX;
      const grad = ctx.createLinearGradient(lx - 6, 0, lx + 4, 0);
      grad.addColorStop(0, 'rgba(16,245,165,0)');
      grad.addColorStop(0.5, 'rgba(16,245,165,0.9)');
      grad.addColorStop(1, 'rgba(16,245,165,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(lx - 6, 0, 10, H);

      // Labels
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = 'rgba(255,150,80,0.85)';
      if (lx > 30) ctx.fillText('before', 3, 10);
      ctx.fillStyle = 'rgba(16,245,165,0.85)';
      if (revealX > 40) ctx.fillText('after', W - 36, 10);

      // Legend dots
      ctx.fillStyle = 'rgba(108,99,255,0.8)';
      ctx.fillRect(3, H-18, 8, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '7px monospace';
      ctx.fillText('positive', 13, H-11);
      ctx.fillStyle = 'rgba(255,120,50,0.8)';
      ctx.fillRect(3, H-8, 8, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillText('→ 0 (ReLU)', 13, H-3);

      if (growing) { revealX += 1.8; if (revealX >= W) growing = false; }
      else { revealX -= 1.8; if (revealX <= 0) growing = true; }
    });
  }

  // ── Step 4 — Max Pooling: 2×2 window sweep + result ────────────────────────

  private drawStep4(canvas: HTMLCanvasElement): void {
    const ctx = this.initCtx(canvas);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const hw = Math.floor((W - 6) / 2);
    const SZ = this.cache!.SZ, PS = SZ >> 1;
    const WSCAN = 20;
    let wx = 0, wy = 0, fc = 0;

    this.loop(() => {
      ctx.clearRect(0, 0, W, H);

      // Left: relu feature map
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.cache!.reluCanvas, 0, 0, hw, H);
      // Right: pooled
      ctx.drawImage(this.cache!.pooledCanvas, hw + 6, 0, hw, H);

      // Separator + arrow
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hw+3, 0); ctx.lineTo(hw+3, H); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.font = '12px sans-serif';
      ctx.fillText('→', hw - 3, H/2 + 5);

      // 2×2 window on left
      const wpx = (wx / SZ) * hw;
      const wpy = (wy / SZ) * H;
      const wpw = (2 / SZ) * hw;
      const wph = (2 / SZ) * H;
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.strokeRect(wpx, wpy, wpw, wph);
      ctx.fillStyle = 'rgba(251,191,36,0.2)';
      ctx.fillRect(wpx, wpy, wpw, wph);

      // Corresponding pooled cell on right (highlighted)
      const cpx = hw + 6 + ((wx>>1) / PS) * hw;
      const cpy = ((wy>>1) / PS) * H;
      const cpw = Math.max(2, hw / PS), cph = Math.max(2, H / PS);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5;
      ctx.strokeRect(cpx, cpy, cpw, cph);

      // Labels
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '8px monospace';
      ctx.fillText('ReLU out', 2, H-2);
      ctx.fillText('Pooled ½', hw+8, H-2);
      ctx.fillStyle = 'rgba(251,191,36,0.8)';
      ctx.fillText('max', wpx + 2, wpy + wph - 2);

      fc++;
      if (fc % 3 === 0) {
        wx += 2;
        if (wx >= WSCAN) { wx = 0; wy = (wy + 2) % WSCAN; }
      }
    });
  }

  // ── Step 5 — Feature Maps: three filters side by side (static) ─────────────

  private drawStep5(canvas: HTMLCanvasElement): void {
    const ctx = this.initCtx(canvas);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const LH = 14;
    const panels = [
      { src: this.cache!.edgesXCanvas, label: 'Horiz edges' },
      { src: this.cache!.edgesYCanvas, label: 'Vert edges'  },
      { src: this.cache!.blurredCanvas, label: 'Smoothed'   },
    ];
    const mw = Math.floor(W / 3) - 2;

    ctx.clearRect(0, 0, W, H);
    panels.forEach((p, i) => {
      const x = i * (mw + 3);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(p.src, x, LH, mw, H - LH);
      ctx.fillStyle = 'rgba(108,99,255,0.9)';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(p.label, x + 2, LH - 3);

      // Border
      ctx.strokeStyle = 'rgba(108,99,255,0.3)'; ctx.lineWidth = 1;
      ctx.strokeRect(x, LH, mw, H - LH);
    });
  }

  // ── Step 6 — Flatten: 2D grid → 1D strip animation ─────────────────────────

  private drawStep6(canvas: HTMLCanvasElement): void {
    const ctx = this.initCtx(canvas);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const PS = this.cache!.SZ >> 1;
    const p255 = this.cache!.pooled255;
    let t = 0; // 0..1

    this.loop(() => {
      ctx.clearRect(0, 0, W, H);

      const gridSide = Math.min(W * 0.52, H - 22);
      const cell = gridSide / PS;
      const gy0 = (H - gridSide) / 2;
      const revealedRows = Math.floor(t * PS);

      // 2D grid
      for (let row = 0; row < PS; row++) {
        for (let col = 0; col < PS; col++) {
          const v = p255[row * PS + col];
          const faded = row < revealedRows;
          ctx.fillStyle = faded ? `rgba(${v},${v},${v},0.2)` : `rgb(${v},${v},${v})`;
          ctx.fillRect(col * cell, gy0 + row * cell, cell - 1, cell - 1);
        }
      }

      // Grid outline
      ctx.strokeStyle = 'rgba(108,99,255,0.2)'; ctx.lineWidth = 0.5;
      ctx.strokeRect(0, gy0, gridSide, gridSide);

      // Dashed connector line
      if (revealedRows > 0) {
        const rowMidY = gy0 + (revealedRows - 0.5) * cell;
        ctx.strokeStyle = 'rgba(108,99,255,0.5)'; ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(gridSide + 2, rowMidY);
        ctx.lineTo(gridSide + 16, H / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 1D strip on right
      const stripX = gridSide + 18;
      const stripW = W - stripX - 4;
      const stripH = 12;
      const stripY = H / 2 - stripH / 2;
      const total = PS * PS;
      const filled = Math.floor(t * total);

      // Strip background
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(stripX, stripY, stripW, stripH);

      for (let i = 0; i < filled; i++) {
        const v = p255[i];
        const bx = stripX + (i / total) * stripW;
        const bw = Math.max(1, stripW / total + 0.5);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(bx, stripY, bw, stripH);
      }

      // Strip border
      ctx.strokeStyle = 'rgba(108,99,255,0.4)'; ctx.lineWidth = 1;
      ctx.strokeRect(stripX, stripY, stripW, stripH);

      // Labels
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '8px monospace';
      ctx.fillText(`${PS}×${PS}`, 2, H - 2);
      ctx.fillText(`${total} values`, stripX, H - 2);

      t += 0.005;
      if (t > 1.2) t = 0;
    });
  }

  // ── Step 7 — Softmax: animated probability bars ─────────────────────────────

  private drawStep7(canvas: HTMLCanvasElement): void {
    this.step7Cancel?.();
    const ctx = this.initCtx(canvas);
    const W = canvas.clientWidth, H = canvas.clientHeight;

    if (!this.predictions.length) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Run classifier', W/2, H/2 - 8);
      ctx.fillText('to see results', W/2, H/2 + 8);
      ctx.textAlign = 'left';
      return;
    }

    const top5 = this.predictions.slice(0, 5);
    const rowH  = Math.floor(H / top5.length);
    const barMaxW = W - 8;
    let animT = 0;
    let active = true;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const tClamped = Math.min(animT, 1);

      top5.forEach((p, i) => {
        const y = i * rowH + 2;
        const rh = rowH - 4;
        const barW = barMaxW * p.probability * tClamped;
        const isTop = i === 0;

        // Bar fill
        const alpha = isTop ? 0.85 : 0.5;
        const grad = ctx.createLinearGradient(0, 0, barMaxW, 0);
        grad.addColorStop(0, isTop ? `rgba(108,99,255,${alpha})` : `rgba(80,90,180,${alpha})`);
        grad.addColorStop(1, isTop ? `rgba(0,212,255,${alpha*0.7})` : `rgba(60,70,150,${alpha*0.4})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, y, barW, rh);

        // Label
        ctx.fillStyle = isTop ? '#e2e8f0' : 'rgba(226,232,240,0.65)';
        ctx.font = `${isTop ? 'bold ' : ''}9px Inter,sans-serif`;
        const label = p.className.length > 20 ? p.className.slice(0, 18) + '…' : p.className;
        ctx.fillText(label, 4, y + rh * 0.68);

        // Percentage (count up with animation)
        ctx.fillStyle = isTop ? '#10f5a5' : 'rgba(255,255,255,0.45)';
        ctx.font = `bold 9px monospace`;
        const pct = (p.probability * 100 * tClamped).toFixed(1) + '%';
        ctx.textAlign = 'right';
        ctx.fillText(pct, W - 2, y + rh * 0.68);
        ctx.textAlign = 'left';
      });
    };

    const tick = () => {
      if (!active) return;
      animT += 0.04;
      draw();
      if (animT < 1.05) {
        const id = requestAnimationFrame(tick);
        this.step7Cancel = () => { active = false; cancelAnimationFrame(id); };
      }
    };

    this.step7Cancel = () => { active = false; };
    tick();
  }

  // ── Canvas / animation utilities ────────────────────────────────────────────

  /** Register a looping RAF — cancelled on stopAll(). */
  private loop(tick: () => void): void {
    let active = true;
    let rafId: number;
    const run = () => { if (!active) return; tick(); rafId = requestAnimationFrame(run); };
    run();
    this.cancelFns.push(() => { active = false; cancelAnimationFrame(rafId); });
  }

  /** Set up a DPI-aware context sized to the canvas's CSS dimensions. */
  private initCtx(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth  || 180;
    const h = canvas.clientHeight || 160;
    canvas.width  = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    return ctx;
  }

  private loadImg(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('img decode failed'));
      img.src = src;
    });
  }

  private readPixels(img: HTMLImageElement, w: number, h: number): Uint8ClampedArray {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const cx = c.getContext('2d')!;
    cx.drawImage(img, 0, 0, w, h);
    return cx.getImageData(0, 0, w, h).data;
  }

  private conv(data: Float32Array, S: number, kernel: number[][]): Float32Array {
    const out = new Float32Array(S * S);
    const K = kernel.length, half = K >> 1;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        let sum = 0;
        for (let ky = 0; ky < K; ky++) {
          for (let kx = 0; kx < K; kx++) {
            const sy = Math.min(Math.max(y + ky - half, 0), S - 1);
            const sx = Math.min(Math.max(x + kx - half, 0), S - 1);
            sum += data[sy * S + sx] * kernel[ky][kx];
          }
        }
        out[y * S + x] = sum;
      }
    }
    return out;
  }

  /** Convert a Float32Array to an offscreen HTMLCanvasElement. */
  private floatToCanvas(
    data: Float32Array, W: number, H: number,
    mode: 'gray' | 'signed'
  ): HTMLCanvasElement {
    let min = Infinity, max = -Infinity, absmax = 0;
    for (let i = 0; i < data.length; i++) {
      min = Math.min(min, data[i]); max = Math.max(max, data[i]);
      absmax = Math.max(absmax, Math.abs(data[i]));
    }
    const range  = (max - min) || 1;
    const buf = new Uint8ClampedArray(W * H * 4);

    for (let i = 0; i < W * H; i++) {
      if (mode === 'signed') {
        const t = data[i] / (absmax || 1); // −1..1
        if (t >= 0) {
          buf[i*4]=Math.round(t*108); buf[i*4+1]=Math.round(t*99); buf[i*4+2]=Math.round(t*255);
        } else {
          buf[i*4]=Math.round(-t*255); buf[i*4+1]=Math.round(-t*100); buf[i*4+2]=0;
        }
      } else {
        const v = Math.round(((data[i] - min) / range) * 255);
        buf[i*4] = buf[i*4+1] = buf[i*4+2] = v;
      }
      buf[i*4+3] = 255;
    }

    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    c.getContext('2d')!.putImageData(new ImageData(buf, W, H), 0, 0);
    return c;
  }
}
