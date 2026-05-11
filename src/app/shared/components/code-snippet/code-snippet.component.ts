import {
  Component, Input, OnChanges, signal, AfterViewInit, ViewChild, ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import Prism from 'prismjs';
import 'prismjs/components/prism-python';

export interface CodeTab {
  label: string;
  language: string;
  code: string;
}

@Component({
  selector: 'app-code-snippet',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './code-snippet.component.html',
  styleUrl: './code-snippet.component.scss',
})
export class CodeSnippetComponent implements OnChanges, AfterViewInit {
  @Input({ required: true }) tabs: CodeTab[] = [];
  @ViewChild('codeEl') codeEl!: ElementRef<HTMLElement>;

  readonly activeIndex = signal(0);
  readonly copied = signal(false);
  readonly collapsed = signal(false);

  highlighted = '';

  ngOnChanges(): void {
    this.highlight();
  }

  ngAfterViewInit(): void {
    this.highlight();
  }

  selectTab(index: number): void {
    this.activeIndex.set(index);
    this.highlight();
  }

  async copy(): Promise<void> {
    const code = this.tabs[this.activeIndex()]?.code ?? '';
    await navigator.clipboard.writeText(code);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  toggleCollapse(): void {
    this.collapsed.update(c => !c);
  }

  private highlight(): void {
    const tab = this.tabs[this.activeIndex()];
    if (!tab) return;
    const grammar = Prism.languages[tab.language] ?? Prism.languages['plain'];
    this.highlighted = Prism.highlight(tab.code, grammar, tab.language);
  }
}
