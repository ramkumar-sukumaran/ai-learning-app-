import { Component, inject, signal, HostListener } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../../core/services/theme.service';
import { ComplexityService } from '../../../core/services/complexity.service';

interface NavModel {
  label: string;
  route: string;
  accent: string;
}

@Component({
  selector: 'app-nav-bar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './nav-bar.component.html',
  styleUrl: './nav-bar.component.scss',
})
export class NavBarComponent {
  readonly theme = inject(ThemeService);
  readonly complexity = inject(ComplexityService);

  readonly menuOpen = signal(false);
  readonly scrolled = signal(false);

  readonly models: NavModel[] = [
    { label: 'CNN',          route: '/models/cnn',         accent: '#6c63ff' },
    { label: 'RNN',          route: '/models/rnn',         accent: '#00d4ff' },
    { label: 'Transformer',  route: '/models/transformer', accent: '#10f5a5' },
    { label: 'GAN',          route: '/models/gan',         accent: '#fbbf24' },
    { label: 'Autoencoder',  route: '/models/autoencoder', accent: '#f87171' },
  ];

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 16);
  }

  toggleMenu(): void {
    this.menuOpen.update(o => !o);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
