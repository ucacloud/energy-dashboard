import { Component, computed, input, signal } from '@angular/core';
import { PAGE_GUIDES, PageGuideKey } from './page-guides';

const STORAGE_KEY = 'emlt.collapsedGuides';

function readCollapsed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

/** "About this page" card: what you're looking at, what an analyst checks, what to try. */
@Component({
  selector: 'app-page-guide',
  template: `
    <section class="card guide" [class.is-collapsed]="collapsed()">
      <button type="button" class="guide-head" (click)="toggle()" [attr.aria-expanded]="!collapsed()">
        <span class="guide-title">About this page</span>
        <span class="muted">{{ collapsed() ? 'Show' : 'Hide' }}</span>
      </button>
      @if (!collapsed()) {
        <div class="guide-body">
          <div class="col">
            <h3>What you're looking at</h3>
            <p>{{ guide().looking }}</p>
          </div>
          <div class="col">
            <h3>What an analyst checks</h3>
            <ul>
              @for (c of guide().checks; track $index) {
                <li>{{ c }}</li>
              }
            </ul>
          </div>
          <div class="col">
            <h3>Try this</h3>
            <ul>
              @for (t of guide().tryThis; track $index) {
                <li>{{ t }}</li>
              }
            </ul>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .guide { border-left: 3px solid var(--c-accent); }
    .guide-head {
      display: flex;
      width: 100%;
      align-items: center;
      justify-content: space-between;
      padding: var(--sp-2) var(--sp-4);
      border: none;
      background: none;
      font: inherit;
      color: inherit;
      cursor: pointer;
      text-align: left;
    }
    .guide-title { font-weight: 600; }
    .guide-body {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--sp-4);
      padding: 0 var(--sp-4) var(--sp-4);
    }
    h3 {
      margin: 0 0 var(--sp-1);
      font-size: var(--fs-xs);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--c-accent);
    }
    p, ul { margin: 0; color: var(--c-text-2); }
    ul { padding-left: 18px; }
    li + li { margin-top: 4px; }
  `,
})
export class PageGuideComponent {
  readonly key = input.required<PageGuideKey>();
  protected readonly guide = computed(() => PAGE_GUIDES[this.key()]);
  private readonly collapsedKeys = signal<string[]>(readCollapsed());
  protected readonly collapsed = computed(() => this.collapsedKeys().includes(this.key()));

  toggle(): void {
    const k = this.key();
    this.collapsedKeys.update((ks) => (ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.collapsedKeys()));
    } catch {
      /* ignore */
    }
  }
}
