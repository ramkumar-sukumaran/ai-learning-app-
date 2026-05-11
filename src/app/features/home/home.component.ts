import {
  Component, ViewChild, ElementRef, AfterViewInit, OnDestroy, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HeroAnimationService } from '../../core/services/hero-animation.service';

interface ModelCard {
  id: string;
  label: string;
  route: string;
  tagline: string;
  difficulty: string;
  difficultyClass: string;
  accent: string;
  icon: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements AfterViewInit, OnDestroy {
  @ViewChild('heroCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  private heroAnim = inject(HeroAnimationService);

  ngAfterViewInit(): void {
    // Defer one frame so the canvas has its CSS dimensions
    requestAnimationFrame(() => {
      this.heroAnim.start(this.canvasRef.nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.heroAnim.stop();
  }

  readonly models: ModelCard[] = [
    {
      id: 'cnn', label: 'CNN', route: '/models/cnn',
      tagline: 'Teaching machines to see',
      difficulty: 'Foundational', difficultyClass: 'badge--primary',
      accent: '#6c63ff', icon: '👁️',
    },
    {
      id: 'rnn', label: 'RNN / LSTM', route: '/models/rnn',
      tagline: 'Memory for sequences',
      difficulty: 'Sequential', difficultyClass: 'badge--secondary',
      accent: '#00d4ff', icon: '🔁',
    },
    {
      id: 'transformer', label: 'Transformer', route: '/models/transformer',
      tagline: 'Attention is all you need',
      difficulty: 'Attention-based', difficultyClass: 'badge--success',
      accent: '#10f5a5', icon: '⚡',
    },
    {
      id: 'gan', label: 'GAN', route: '/models/gan',
      tagline: 'A forger vs. a detective',
      difficulty: 'Generative', difficultyClass: 'badge--primary',
      accent: '#fbbf24', icon: '🎨',
    },
    {
      id: 'autoencoder', label: 'Autoencoder', route: '/models/autoencoder',
      tagline: 'Compress, then reconstruct',
      difficulty: 'Generative', difficultyClass: 'badge--secondary',
      accent: '#f87171', icon: '🗜️',
    },
  ];

  readonly features = [
    { icon: '🎬', title: 'Step-by-Step Animations', desc: 'Every layer, every operation — animated as you scroll.' },
    { icon: '∑',  title: 'Math on Hover',           desc: 'KaTeX formula tooltips appear on demand in Expert mode.' },
    { icon: '🧪', title: 'Live Playground',          desc: 'Tune hyperparameters and watch the model change live.' },
    { icon: '💻', title: 'Code Examples',             desc: 'Python + TensorFlow snippets auto-update with your params.' },
  ];
}
