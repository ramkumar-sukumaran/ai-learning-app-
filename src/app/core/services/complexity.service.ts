import { Injectable, signal } from '@angular/core';

export type Complexity = 'beginner' | 'expert';

@Injectable({ providedIn: 'root' })
export class ComplexityService {
  private readonly STORAGE_KEY = 'ai-learn-complexity';

  readonly level = signal<Complexity>(
    (localStorage.getItem(this.STORAGE_KEY) as Complexity) ?? 'beginner'
  );

  readonly isExpert = () => this.level() === 'expert';

  toggle(): void {
    this.level.update(l => {
      const next = l === 'beginner' ? 'expert' : 'beginner';
      localStorage.setItem(this.STORAGE_KEY, next);
      return next;
    });
  }

  set(level: Complexity): void {
    this.level.set(level);
    localStorage.setItem(this.STORAGE_KEY, level);
  }
}
