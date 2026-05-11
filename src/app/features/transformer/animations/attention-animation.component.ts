import {
  Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, NgZone, inject
} from '@angular/core';

@Component({
  selector: 'app-attention-animation',
  standalone: true,
  template: `<canvas #canvas class="attn-canvas" aria-label="Self-attention animation"></canvas>`,
  styles: [`.attn-canvas { width:100%; height:240px; display:block; border-radius:var(--radius-md); background:var(--bg-surface); }`],
})
export class AttentionAnimationComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  private animId = 0;
  private frame = 0;
  private zone = inject(NgZone);
  private tokens = ['I', 'love', 'neural', 'nets'];

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = canvas.offsetWidth  * dpr;
    canvas.height = canvas.offsetHeight * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    const W = canvas.offsetWidth; const H = canvas.offsetHeight;

    this.zone.runOutsideAngular(() => {
      const draw = () => {
        this.render(ctx, W, H);
        this.animId = requestAnimationFrame(draw);
      };
      draw();
    });
  }

  ngOnDestroy(): void { cancelAnimationFrame(this.animId); }

  private render(ctx: CanvasRenderingContext2D, W: number, H: number): void {
    ctx.clearRect(0, 0, W, H);
    this.frame++;

    const n = this.tokens.length;
    const spacing = W / (n + 1);
    const rowY  = H * 0.28;  // query row
    const rowY2 = H * 0.72;  // key row

    // Animate which query token is attending (cycles)
    const cycleLen = 120;
    const activeQ = Math.floor(this.frame / cycleLen) % n;
    const t = (this.frame % cycleLen) / cycleLen; // 0→1 within cycle

    // Build animated attention weights for the active query
    const rawWeights = this.tokens.map((_, i) => {
      const base = i === activeQ ? 0.6 : 0.1 + Math.random() * 0.2;
      return base;
    });
    const sum = rawWeights.reduce((a, b) => a + b, 0);
    const weights = rawWeights.map(w => w / sum);

    // Draw attention arcs from active query to all keys
    for (let k = 0; k < n; k++) {
      const qx = spacing * (activeQ + 1);
      const kx = spacing * (k + 1);
      const alpha = weights[k] * 0.9;

      ctx.strokeStyle = `rgba(16,245,165,${alpha})`;
      ctx.lineWidth = 1 + weights[k] * 3;

      // Bezier arc
      ctx.beginPath();
      ctx.moveTo(qx, rowY + 20);
      ctx.bezierCurveTo(qx, H * 0.5, kx, H * 0.5, kx, rowY2 - 20);
      ctx.stroke();

      // Animated dot travelling along the arc
      const dotT = t;
      const dotX = this.bezierPoint(qx, qx, kx, kx, dotT);
      const dotY = this.bezierPoint(rowY + 20, H * 0.5, H * 0.5, rowY2 - 20, dotT);
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(16,245,165,${alpha})`;
      ctx.shadowColor = '#10f5a5';
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Draw Query tokens (top row)
    for (let i = 0; i < n; i++) {
      const x = spacing * (i + 1);
      const isActive = i === activeQ;
      this.drawToken(ctx, x, rowY, this.tokens[i], isActive, '#6c63ff', isActive ? 'Q' : '');
    }

    // Draw Key tokens (bottom row)
    for (let i = 0; i < n; i++) {
      const x = spacing * (i + 1);
      const alpha = weights[i];
      this.drawToken(ctx, x, rowY2, this.tokens[i], false, `rgba(0,212,255,${0.3 + alpha * 0.7})`, 'K');

      // Show weight
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(0,212,255,${0.5 + alpha * 0.5})`;
      ctx.fillText(weights[i].toFixed(2), x, rowY2 + 34);
    }

    // Labels
    ctx.font = '11px Inter'; ctx.fillStyle = 'rgba(100,116,139,0.7)'; ctx.textAlign = 'left';
    ctx.fillText('Query →', 6, rowY + 5);
    ctx.fillText('Keys →', 6, rowY2 + 5);
  }

  private drawToken(
    ctx: CanvasRenderingContext2D, x: number, y: number,
    label: string, active: boolean, color: string, badge: string
  ): void {
    const r = 20;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = active ? color : color.startsWith('rgba') ? color : 'rgba(108,99,255,0.15)';
    if (active) { ctx.shadowColor = color; ctx.shadowBlur = 16; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = active ? color : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = active ? 2 : 1;
    ctx.stroke();

    ctx.font = '11px Inter'; ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#fff' : '#94a3b8';
    ctx.fillText(label, x, y + 4);

    if (badge) {
      ctx.font = 'bold 9px Inter'; ctx.fillStyle = active ? '#fff' : '#64748b';
      ctx.fillText(badge, x, y - 26);
    }
  }

  // Cubic Bezier interpolation for a single axis
  private bezierPoint(p0: number, p1: number, p2: number, p3: number, t: number): number {
    const t2 = 1 - t;
    return t2 * t2 * t2 * p0 + 3 * t2 * t2 * t * p1 + 3 * t2 * t * t * p2 + t * t * t * p3;
  }
}
