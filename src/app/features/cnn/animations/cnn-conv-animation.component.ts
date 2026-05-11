import {
  Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, Input
} from '@angular/core';

@Component({
  selector: 'app-cnn-conv-animation',
  standalone: true,
  template: `<canvas #canvas class="conv-canvas" [attr.aria-label]="label"></canvas>`,
  styles: [`.conv-canvas { width: 100%; height: 200px; display: block; border-radius: var(--radius-md); background: var(--bg-surface); }`],
})
export class CnnConvAnimationComponent implements AfterViewInit, OnDestroy {
  @Input() label = 'Convolution animation';
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private animId = 0;
  private frame = 0;

  // Grid of pixel values (8×8 input, 5×5 feature map after 3×3 kernel)
  private readonly GRID = 8;
  private readonly KERNEL = 3;

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = canvas.offsetWidth  * dpr;
    canvas.height = canvas.offsetHeight * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    this.animate(ctx, canvas.offsetWidth, canvas.offsetHeight);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animId);
  }

  private animate(ctx: CanvasRenderingContext2D, W: number, H: number): void {
    const gridSize  = this.GRID;
    const cellSize  = Math.min(W, H) / (gridSize + 6);
    const pad       = 24;
    const inputOriX = pad;
    const inputOriY = (H - gridSize * cellSize) / 2;
    const outCols   = gridSize - this.KERNEL + 1;
    const outOriX   = inputOriX + (gridSize + 2) * cellSize;
    const outOriY   = (H - outCols * cellSize) / 2;
    const totalPos  = outCols * outCols;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      const pos   = Math.floor(this.frame / 18) % totalPos;
      const kRow  = Math.floor(pos / outCols);
      const kCol  = pos % outCols;

      // Draw input grid
      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          const inKernel = r >= kRow && r < kRow + this.KERNEL && c >= kCol && c < kCol + this.KERNEL;
          const brightness = 40 + ((r * 31 + c * 17) % 80);
          ctx.fillStyle = inKernel
            ? `rgba(108,99,255,0.5)`
            : `rgba(${brightness},${brightness + 20},${brightness + 60},0.6)`;
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.lineWidth = 1;
          ctx.fillRect(inputOriX + c * cellSize, inputOriY + r * cellSize, cellSize - 1, cellSize - 1);
          ctx.strokeRect(inputOriX + c * cellSize, inputOriY + r * cellSize, cellSize - 1, cellSize - 1);
        }
      }

      // Arrow
      ctx.strokeStyle = 'rgba(0,212,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(inputOriX + gridSize * cellSize + 4, H / 2);
      ctx.lineTo(outOriX - 8, H / 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,212,255,0.6)';
      ctx.beginPath();
      ctx.moveTo(outOriX - 4, H / 2 - 5);
      ctx.lineTo(outOriX + 2, H / 2);
      ctx.lineTo(outOriX - 4, H / 2 + 5);
      ctx.fill();

      // Draw output (feature map)
      for (let r = 0; r < outCols; r++) {
        for (let c = 0; c < outCols; c++) {
          const isComputed = r < kRow || (r === kRow && c <= kCol);
          const isCurrent  = r === kRow && c === kCol;
          ctx.fillStyle = isCurrent
            ? 'rgba(16,245,165,0.8)'
            : isComputed
              ? 'rgba(108,99,255,0.4)'
              : 'rgba(255,255,255,0.05)';
          ctx.strokeStyle = isCurrent ? '#10f5a5' : 'rgba(255,255,255,0.06)';
          ctx.lineWidth = isCurrent ? 2 : 1;
          ctx.fillRect(outOriX + c * cellSize, outOriY + r * cellSize, cellSize - 1, cellSize - 1);
          ctx.strokeRect(outOriX + c * cellSize, outOriY + r * cellSize, cellSize - 1, cellSize - 1);
        }
      }

      // Labels
      ctx.fillStyle = 'rgba(100,116,139,0.9)';
      ctx.font = `${Math.max(10, cellSize * 0.8)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Input', inputOriX + (gridSize * cellSize) / 2, inputOriY - 8);
      ctx.fillText('Feature Map', outOriX + (outCols * cellSize) / 2, outOriY - 8);

      this.frame++;
      this.animId = requestAnimationFrame(draw);
    };

    draw();
  }
}
