import { Injectable, NgZone } from '@angular/core';

interface Node {
  x: number; y: number;
  vx: number; vy: number;
  radius: number;
  layer: number;
  pulse: number;
  pulseSpeed: number;
}

interface Pulse {
  from: Node; to: Node;
  progress: number; speed: number;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class HeroAnimationService {
  private animId = 0;
  private nodes: Node[] = [];
  private pulses: Pulse[] = [];
  private edges: [number, number][] = [];
  private W = 0;
  private H = 0;

  constructor(private zone: NgZone) {}

  start(canvas: HTMLCanvasElement): void {
    this.stop();

    // Skip animation entirely if user prefers reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dpr = window.devicePixelRatio || 1;
    this.W = canvas.offsetWidth;
    this.H = canvas.offsetHeight;
    canvas.width  = this.W * dpr;
    canvas.height = this.H * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);

    this.buildGraph();

    this.zone.runOutsideAngular(() => {
      const draw = () => {
        this.render(ctx);
        this.animId = requestAnimationFrame(draw);
      };
      draw();
    });
  }

  stop(): void {
    cancelAnimationFrame(this.animId);
  }

  private buildGraph(): void {
    // Build a layered feedforward-style network: 4 → 6 → 6 → 4 → 2
    const layerSizes = [4, 6, 6, 4, 2];
    const layerCount  = layerSizes.length;
    this.nodes = [];
    this.edges = [];
    this.pulses = [];

    layerSizes.forEach((size, li) => {
      const xFrac = (li + 1) / (layerCount + 1);
      for (let ni = 0; ni < size; ni++) {
        const yFrac = (ni + 1) / (size + 1);
        this.nodes.push({
          x: xFrac * this.W,
          y: yFrac * this.H,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          radius: 5 + Math.random() * 3,
          layer: li,
          pulse: 0,
          pulseSpeed: 0.01 + Math.random() * 0.02,
        });
      }
    });

    // Connect consecutive layers
    let offset = 0;
    layerSizes.forEach((size, li) => {
      if (li < layerCount - 1) {
        const nextOffset = offset + size;
        const nextSize = layerSizes[li + 1];
        for (let a = 0; a < size; a++) {
          for (let b = 0; b < nextSize; b++) {
            this.edges.push([offset + a, nextOffset + b]);
          }
        }
      }
      offset += size;
    });

    // Seed some moving pulses along edges
    this.spawnPulses();
  }

  private spawnPulses(): void {
    this.pulses = this.edges
      .filter(() => Math.random() > 0.6)
      .map(([a, b]) => ({
        from: this.nodes[a],
        to: this.nodes[b],
        progress: Math.random(),
        speed: 0.003 + Math.random() * 0.007,
        active: true,
      }));
  }

  private render(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, this.W, this.H);

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const edgeColor   = isDark ? 'rgba(108,99,255,0.12)' : 'rgba(79,70,229,0.10)';
    const nodeColor   = isDark ? 'rgba(108,99,255,0.55)' : 'rgba(79,70,229,0.45)';
    const pulseColor  = isDark ? '#00d4ff' : '#0284c7';
    const glowColor   = isDark ? 'rgba(108,99,255,0.25)' : 'rgba(79,70,229,0.2)';

    // Draw edges
    this.edges.forEach(([a, b]) => {
      const na = this.nodes[a]; const nb = this.nodes[b];
      ctx.beginPath();
      ctx.moveTo(na.x, na.y);
      ctx.lineTo(nb.x, nb.y);
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Draw pulses
    this.pulses.forEach(p => {
      p.progress += p.speed;
      if (p.progress > 1) p.progress = 0;
      const px = p.from.x + (p.to.x - p.from.x) * p.progress;
      const py = p.from.y + (p.to.y - p.from.y) * p.progress;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = pulseColor;
      ctx.shadowColor = pulseColor;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // Draw nodes
    this.nodes.forEach(n => {
      n.pulse += n.pulseSpeed;
      const glowRadius = n.radius + Math.sin(n.pulse) * 2;

      // Glow
      const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, glowRadius * 4);
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, glowRadius * 4, 0, Math.PI * 2);
      ctx.fill();

      // Core
      ctx.beginPath();
      ctx.arc(n.x, n.y, glowRadius, 0, Math.PI * 2);
      ctx.fillStyle = nodeColor;
      ctx.fill();

      // Drift gently
      n.x += n.vx;
      n.y += n.vy;
      const xBase = (n.layer + 1) / 6 * this.W;
      if (Math.abs(n.x - xBase) > 40) n.vx *= -1;
      if (n.y < 20 || n.y > this.H - 20) n.vy *= -1;
    });
  }
}
