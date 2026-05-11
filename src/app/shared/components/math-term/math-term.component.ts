import {
  Component, Input, ElementRef, OnInit, inject, signal, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ComplexityService } from '../../../core/services/complexity.service';
import katex from 'katex';

@Component({
  selector: 'app-math-term',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './math-term.component.html',
  styleUrl: './math-term.component.scss',
})
export class MathTermComponent implements OnInit {
  @Input({ required: true }) latex = '';
  @Input() label = '';

  readonly complexity = inject(ComplexityService);
  readonly pinned = signal(false);
  readonly hovered = signal(false);

  renderedLatex = '';

  ngOnInit(): void {
    try {
      this.renderedLatex = katex.renderToString(this.latex, {
        throwOnError: false,
        displayMode: false,
      });
    } catch {
      this.renderedLatex = this.latex;
    }
  }

  get showPopover(): boolean {
    return this.complexity.isExpert() && (this.hovered() || this.pinned());
  }

  togglePin(): void {
    this.pinned.update(p => !p);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.pinned.set(false);
  }
}
