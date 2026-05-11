import {
  Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, NgZone, inject
} from '@angular/core';

@Component({
  selector: 'app-autoencoder-funnel-animation',
  standalone: true,
  template: `<canvas #canvas class="ae-canvas" aria-label="Autoencoder encoder-decoder animation"></canvas>`,
  styles: [`.ae-canvas { width:100%; height:220px; display:block; border-radius:var(--radius-md); background:var(--bg-surface); }`],
})
export class AutoencoderFunnelAnimationComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  private animId = 0;
  private frame = 0;
  private zone = inject(NgZone);

  // Layer neuron counts: input → encoder → latent → decoder → output
  private layers = [8, 5, 2, 5, 8];
  private layerLabels = ['Input', 'Enc 1', 'Latent', 'Dec 1', 'Output'];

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

    const n = this.layers.length;
    const layerX = (i: number) => (W / (n + 1)) * (i + 1);
    const nodeR = 9;
    const pad = 28;

    // Animate: a "signal" pulse travels left→right through encoder, then right side mirrors
    const cycleLen = 180;
    const t = (this.frame % cycleLen) / cycleLen; // 0 → 1
    const activePulse = t * (n - 1); // which layer gap is being traversed

    // Draw edges between consecutive layers
    for (let li = 0; li < n - 1; li++) {
      const x1 = layerX(li); const x2 = layerX(li + 1);
      const count1 = this.layers[li]; const count2 = this.layers[li + 1];
      const isEncoder = li < Math.floor(n / 2);
      const edgeAlpha = li === Math.floor(activePulse) ? 0.35 : 0.08;

      for (let a = 0; a < count1; a++) {
        const y1 = this.nodeY(a, count1, H, pad);
        for (let b = 0; b < count2; b++) {
          const y2 = this.nodeY(b, count2, H, pad);
          ctx.strokeStyle = isEncoder
            ? `rgba(108,99,255,${edgeAlpha})`
            : `rgba(248,113,113,${edgeAlpha})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
      }
    }

    // Animate travelling pulse dot along the active edge
    if (activePulse < n - 1) {
      const li = Math.floor(activePulse);
      const lFrac = activePulse - li; // 0→1 within this gap
      const x1 = layerX(li); const x2 = layerX(li + 1);
      const midNode1 = Math.floor(this.layers[li] / 2);
      const midNode2 = Math.floor(this.layers[li + 1] / 2);
      const y1 = this.nodeY(midNode1, this.layers[li], H, pad);
      const y2 = this.nodeY(midNode2, this.layers[li + 1], H, pad);
      const px = x1 + (x2 - x1) * lFrac;
      const py = y1 + (y2 - y1) * lFrac;
      const isEncoder = li < Math.floor(n / 2);
      const pColor = isEncoder ? '#6c63ff' : '#f87171';
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = pColor; ctx.shadowColor = pColor; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
    }

    // Draw nodes
    for (let li = 0; li < n; li++) {
      const x = layerX(li);
      const count = this.layers[li];
      const isLatent = li === Math.floor(n / 2);
      const isEncoder = li <= Math.floor(n / 2);
      const baseColor = isLatent ? '#10f5a5' : isEncoder ? '#6c63ff' : '#f87171';

      for (let ni = 0; ni < count; ni++) {
        const y = this.nodeY(ni, count, H, pad);
        const glow = isLatent ? 18 : 10;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, glow);
        grad.addColorStop(0, baseColor + '60');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y, glow, 0, Math.PI * 2); ctx.fill();

        ctx.beginPath(); ctx.arc(x, y, nodeR + (isLatent ? 3 : 0), 0, Math.PI * 2);
        ctx.fillStyle = baseColor + (isLatent ? 'cc' : '55');
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = isLatent ? 2 : 1;
        ctx.fill(); ctx.stroke();
      }

      // Layer label
      ctx.font = '10px Inter'; ctx.textAlign = 'center';
      ctx.fillStyle = isLatent ? '#10f5a5' : '#64748b';
      ctx.fillText(this.layerLabels[li], x, H - 6);
      ctx.fillStyle = '#475569'; ctx.font = '9px Inter';
      ctx.fillText(`(${count})`, x, H - 6 + 10);
    }

    // Bottleneck annotation
    const lx = layerX(Math.floor(n / 2));
    ctx.font = '9px Inter'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(16,245,165,0.6)';
    ctx.fillText('← bottleneck →', lx, 14);
  }

  private nodeY(index: number, total: number, H: number, pad: number): number {
    const usableH = H - pad * 2;
    return pad + (index + 0.5) * (usableH / total);
  }
}
