import { Component, HostListener, computed, inject } from '@angular/core';
import { LearnModeService } from './learn-mode.service';
import { GLOSSARY, GlossaryKey } from './glossary';

/** Right-side explanation drawer, opened from any <app-term> while Learn mode is on. */
@Component({
  selector: 'app-learn-panel',
  template: `
    @if (entry(); as e) {
      <aside class="panel" role="dialog" aria-modal="false" [attr.aria-label]="e.name">
        <header class="panel-head">
          <div>
            <div class="eyebrow">Learn · {{ e.term }}</div>
            <h2>{{ e.name }}</h2>
          </div>
          <button class="btn btn--ghost" type="button" (click)="learn.close()" aria-label="Close explanation">✕</button>
        </header>
        <div class="panel-body">
          <p class="lead">{{ e.short }}</p>
          @for (para of e.body; track $index) {
            <p>{{ para }}</p>
          }
          <h3>Why an analyst cares</h3>
          <p>{{ e.analyst }}</p>
          <h3>Reference</h3>
          <p class="ref">{{ e.ref }}</p>
          <h3>Related terms</h3>
          <div class="related">
            @for (k of related(); track k) {
              <button class="badge badge--plain badge--accent" type="button" (click)="learn.open(k)">{{ k === 'SETTLEMENT' ? 'Settlement' : k }}</button>
            }
          </div>
        </div>
      </aside>
    }
  `,
  styles: `
    .panel {
      position: fixed;
      top: var(--topbar-h);
      right: 0;
      bottom: 0;
      z-index: 50;
      width: min(var(--panel-w), 100vw);
      display: flex;
      flex-direction: column;
      background: var(--c-surface);
      border-left: 1px solid var(--c-border);
      box-shadow: var(--shadow-2);
    }
    .panel-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--sp-3);
      padding: var(--sp-4);
      border-bottom: 1px solid var(--c-border);
    }
    .eyebrow {
      font-size: var(--fs-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--c-accent);
    }
    h2 { font-size: var(--fs-xl); margin-top: 2px; }
    h3 {
      margin: var(--sp-4) 0 var(--sp-2);
      font-size: var(--fs-xs);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--c-text-3);
    }
    .panel-body { padding: var(--sp-4); overflow-y: auto; }
    .lead { font-size: var(--fs-lg); color: var(--c-text); }
    p { color: var(--c-text-2); }
    .ref { font-size: var(--fs-sm); padding-left: var(--sp-3); border-left: 2px solid var(--c-accent); }
    .related { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
    .related .badge { cursor: pointer; font: inherit; font-size: var(--fs-xs); font-weight: 600; }
  `,
})
export class LearnPanelComponent {
  protected readonly learn = inject(LearnModeService);
  protected readonly entry = computed(() => {
    const key = this.learn.activeKey();
    return key ? GLOSSARY[key] : null;
  });
  protected readonly related = computed(() =>
    (Object.keys(GLOSSARY) as GlossaryKey[]).filter((k) => k !== this.learn.activeKey()),
  );

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.learn.close();
  }
}
