import { Component, computed, inject, input, signal } from '@angular/core';
import { LearnModeService } from './learn-mode.service';
import { GlossaryKey } from './glossary';

/**
 * Wraps a market term. With Learn mode on it gets a dotted underline,
 * a hover/focus tooltip, and opens the explanation panel on click.
 *
 *   <app-term key="MCC">Congestion</app-term>
 */
@Component({
  selector: 'app-term',
  template: `<span
      [class.term--on]="learn.enabled()"
      [attr.tabindex]="learn.enabled() ? 0 : null"
      [attr.role]="learn.enabled() ? 'button' : null"
      [attr.aria-label]="learn.enabled() ? entry().name + ': open explanation' : null"
      (mouseenter)="show($event)"
      (focus)="show($event)"
      (mouseleave)="tip.set(null)"
      (blur)="tip.set(null)"
      (click)="openPanel($event)"
      (keydown.enter)="openPanel($event)"
      (keydown.space)="openPanel($event)"
      ><ng-content
    /></span>
    @if (tip(); as pos) {
      <span class="term-tip" role="tooltip" [style.top.px]="pos.top" [style.left.px]="pos.left">
        <strong>{{ entry().name }}</strong>{{ entry().short }}
        <em>Click for more</em>
      </span>
    }`,
  styles: `:host { display: inline; }`,
})
export class TermComponent {
  readonly key = input.required<GlossaryKey>();
  protected readonly learn = inject(LearnModeService);
  protected readonly entry = computed(() => this.learn.entry(this.key()));
  protected readonly tip = signal<{ top: number; left: number } | null>(null);

  show(event: Event): void {
    if (!this.learn.enabled()) return;
    const rect = (event.target as HTMLElement).getBoundingClientRect();
    const left = Math.min(rect.left, window.innerWidth - 296);
    this.tip.set({ top: rect.bottom + 6, left: Math.max(8, left) });
  }

  openPanel(event: Event): void {
    if (!this.learn.enabled()) return;
    event.preventDefault();
    event.stopPropagation();
    this.tip.set(null);
    this.learn.open(this.key());
  }
}
