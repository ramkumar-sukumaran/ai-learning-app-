import {
  Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, NgZone, inject
} from '@angular/core';

@Component({
  selector: 'app-rnn-hidden-state-animation',
  standalone: true,
  template: `<canvas #canvas class="rnn-canvas" aria-label="RNN hidden state animation"></canvas>`,
  styles: [`.rnn-canvas { width:100%; height:220px; display:block; border-radius:var(--radius-md); background:var(--bg-surface); }`],
})
export class RnnHiddenStateAnimationComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  private animId = 0;
  private frame = 0;
  private zone = inject(NgZone);

  // Sequence of 7 tokens
  private tokens = ['The', 'cat', 'sat', 'on', 'the', 'mat', '.'];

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
    const n = this.tokens.length;
    const cellW = W / (n + 1);
    const speed = 0.008;
    this.frame++;

    // Current active step (cycles every 80 frames)
    const cycleLen = 80;
    const step = Math.floor((this.frame * speed * cycleLen) % (n * cycleLen) / cycleLen);
    const progress = ((this.frame * speed * cycleLen) % cycleLen) / cycleLen;

    // Draw recurrent arrows + RNN cells
    for (let i = 0; i < n; i++) {
      const cx = cellW * (i + 1);
      const cy = H * 0.45;
      const isActive = i === step;
      const isPast   = i < step;

      // Token label above
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isActive ? '#e2e8f0' : isPast ? '#6c63ff' : '#64748b';
      ctx.fillText(this.tokens[i], cx, cy - 44);

      // RNN cell box
      const boxSize = 36;
      ctx.fillStyle = isActive
        ? 'rgba(108,99,255,0.5)'
        : isPast
          ? 'rgba(108,99,255,0.2)'
          : 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = isActive ? '#6c63ff' : isPast ? 'rgba(108,99,255,0.4)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = isActive ? 2 : 1;
      const bx = cx - boxSize / 2; const by = cy - boxSize / 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxSize, boxSize, 6);
      ctx.fill(); ctx.stroke();

      // "h" label in box
      ctx.font = 'bold 13px Inter';
      ctx.fillStyle = isActive ? '#fff' : '#6c63ff';
      ctx.fillText('h', cx, cy + 5);

      // Hidden state bar (memory visualisation)
      const barH = 10;
      const barW = 50;
      const barX = cx - barW / 2;
      const barY = cy + 28;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 3); ctx.fill();

      const fillFrac = isPast ? 0.4 + (i / n) * 0.5 : isActive ? progress * 0.9 : 0;
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, '#6c63ff');
      grad.addColorStop(1, '#00d4ff');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.roundRect(barX, barY, barW * fillFrac, barH, 3); ctx.fill();

      // Arrow to next cell
      if (i < n - 1) {
        const ax = cx + boxSize / 2 + 2;
        const ay = cy;
        const ax2 = cellW * (i + 2) - boxSize / 2 - 2;
        ctx.strokeStyle = isPast ? 'rgba(108,99,255,0.5)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash(isPast ? [] : [4, 4]);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax2, ay); ctx.stroke();
        ctx.setLineDash([]);
        // Arrowhead
        if (isPast) {
          ctx.fillStyle = 'rgba(108,99,255,0.5)';
          ctx.beginPath();
          ctx.moveTo(ax2, ay - 4); ctx.lineTo(ax2 + 5, ay); ctx.lineTo(ax2, ay + 4);
          ctx.fill();
        }
      }
    }

    // Active step pulse animation
    if (step < n) {
      const cx = cellW * (step + 1); const cy = H * 0.45;
      ctx.strokeStyle = `rgba(0,212,255,${0.5 - progress * 0.5})`;
      ctx.lineWidth = 2;
      const r = 22 + progress * 14;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }

    // Legend
    ctx.font = '11px Inter'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(100,116,139,0.8)';
    ctx.fillText('Memory bar: how much context each step carries', 12, H - 10);
  }
}
