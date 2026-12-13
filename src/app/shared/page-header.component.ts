import { Component, computed, input } from '@angular/core';
import { formatCpt } from './time';

export type HeaderSource = 'live' | 'stale' | 'sample' | null;

/**
 * Standard page header: title, optional description, data-freshness line
 * and a data-source badge (Live / Delayed / Sample data). Extra actions can
 * be projected on the right.
 */
@Component({
  selector: 'app-page-header',
  template: `
    <div class="ph">
      <div class="ph-main">
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p class="ph-sub">{{ subtitle() }}</p>
        }
      </div>
      <div class="ph-meta">
        @if (note()) {
          <span class="muted">{{ note() }}</span>
        }
        @if (updatedText()) {
          <span class="muted">Data as of {{ updatedText() }}</span>
        }
        @switch (effectiveSource()) {
          @case ('live') {
            <span class="badge badge--ok" title="Live public market data">Live</span>
          }
          @case ('stale') {
            <span class="badge badge--warn" title="The latest refresh failed; showing the last good data">Delayed</span>
          }
          @case ('sample') {
            <span class="badge badge--warn" title="This page shows sample data, not live market data">Sample data</span>
          }
        }
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .ph {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--sp-3);
      padding-bottom: var(--sp-3);
      border-bottom: 1px solid var(--c-border);
    }
    h1 { font-size: 20px; font-weight: 500; }
    .ph-sub { margin: 2px 0 0; color: var(--c-text-2); max-width: 70ch; }
    .ph-meta { display: flex; align-items: center; gap: var(--sp-3); font-size: var(--fs-sm); }
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly updated = input<string | Date | null>();
  /** Shorthand for source="sample" on pages that are not live yet. */
  readonly sample = input(false);
  readonly source = input<HeaderSource>(null);
  /** Extra context shown left of the badge, e.g. "Operating day Dec 7, 2026". */
  readonly note = input<string>();

  protected readonly updatedText = computed(() => formatCpt(this.updated()));
  protected readonly effectiveSource = computed<HeaderSource>(() => this.source() ?? (this.sample() ? 'sample' : null));
}
