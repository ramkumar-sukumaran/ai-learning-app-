import {
  Component, Input, ElementRef, OnInit, AfterViewInit, OnDestroy, signal, inject, NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ComplexityService } from '../../../core/services/complexity.service';
import katex from 'katex';
import gsap from 'gsap';

@Component({
  selector: 'app-step-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './step-card.component.html',
  styleUrl: './step-card.component.scss',
})
export class StepCardComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() stepNumber = 1;
  @Input() title = '';
  @Input() beginnerText = '';
  @Input() expertText = '';
  @Input() whyItMatters = '';
  @Input() mathLatex = '';
  @Input() mathLabel = 'Formula';

  readonly complexity = inject(ComplexityService);
  readonly visible = signal(false);

  renderedMath = '';

  private observer!: IntersectionObserver;
  private el = inject(ElementRef);
  private zone = inject(NgZone);

  ngOnInit(): void {
    if (this.mathLatex) {
      try {
        this.renderedMath = katex.renderToString(this.mathLatex, {
          throwOnError: false,
          displayMode: true,
        });
      } catch {
        this.renderedMath = this.mathLatex;
      }
    }
  }

  ngAfterViewInit(): void {
    const el = this.el.nativeElement as HTMLElement;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting) {
          this.visible.set(true);
          this.zone.runOutsideAngular(() => {
            if (prefersReduced) {
              gsap.set(el, { opacity: 1, y: 0 });
            } else {
              gsap.fromTo(
                el,
                { opacity: 0, y: 40, scale: 0.97 },
                {
                  opacity: 1, y: 0, scale: 1,
                  duration: 0.65,
                  ease: 'power3.out',
                  delay: (this.stepNumber - 1) * 0.05,
                }
              );
              const children = el.querySelectorAll(
                '.step-card__number, .step-card__title, .step-card__text, .step-card__callout, .step-card__formula'
              );
              gsap.fromTo(
                children,
                { opacity: 0, y: 16 },
                { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out', delay: 0.2 }
              );
            }
          });
          this.observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    if (!prefersReduced) {
      gsap.set(el, { opacity: 0, y: 40 });
    }

    this.observer.observe(el);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
