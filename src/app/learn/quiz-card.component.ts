import { Component, inject, input, signal } from '@angular/core';
import { LearnModeService } from './learn-mode.service';

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
}

/** "Check your understanding" card. Only rendered while Learn mode is on. */
@Component({
  selector: 'app-quiz-card',
  template: `
    @if (learn.enabled()) {
      <section class="card quiz">
        <header class="card-header">
          <span class="card-title">Check your understanding</span>
          @if (questions().length) {
            <span class="badge badge--accent badge--plain">{{ score() }} / {{ questions().length }}</span>
          }
        </header>
        <div class="card-body">
          @for (q of questions(); track q.prompt; let qi = $index) {
            <div class="q">
              <p class="prompt">{{ qi + 1 }}. {{ q.prompt }}</p>
              <div class="opts">
                @for (opt of q.options; track opt; let oi = $index) {
                  <button
                    type="button"
                    class="opt"
                    [class.is-right]="picked()[qi] !== undefined && oi === q.answer"
                    [class.is-wrong]="picked()[qi] === oi && oi !== q.answer"
                    [disabled]="picked()[qi] !== undefined"
                    (click)="pick(qi, oi)"
                  >{{ opt }}</button>
                }
              </div>
              @if (picked()[qi] !== undefined) {
                <p class="explain">
                  <strong>{{ picked()[qi] === q.answer ? 'Correct.' : 'Not quite.' }}</strong> {{ q.explain }}
                </p>
              }
            </div>
          } @empty {
            <p class="muted">Questions for this page are coming soon.</p>
          }
        </div>
        @if (questions().length) {
          <footer class="card-footer">
            <button type="button" class="btn btn--ghost" (click)="reset()">Reset</button>
          </footer>
        }
      </section>
    }
  `,
  styles: `
    .quiz { border-top: 2px solid var(--c-accent); }
    .q + .q { margin-top: var(--sp-4); padding-top: var(--sp-4); border-top: 1px solid var(--c-border); }
    .prompt { font-weight: 600; margin-bottom: var(--sp-2); }
    .opts { display: grid; gap: var(--sp-1); }
    .opt {
      text-align: left;
      padding: 6px var(--sp-3);
      border: 1px solid var(--c-border);
      border-radius: var(--radius);
      background: var(--c-surface);
      font: inherit;
      color: inherit;
      cursor: pointer;
    }
    .opt:hover:not(:disabled) { border-color: var(--c-accent); }
    .opt:disabled { cursor: default; }
    .opt.is-right { background: var(--c-ok-soft); border-color: var(--c-ok); }
    .opt.is-wrong { background: var(--c-bad-soft); border-color: var(--c-bad); }
    .explain { margin: var(--sp-2) 0 0; font-size: var(--fs-sm); color: var(--c-text-2); }
    .card-footer { padding: var(--sp-1) var(--sp-2); }
  `,
})
export class QuizCardComponent {
  readonly questions = input<QuizQuestion[]>([]);
  protected readonly learn = inject(LearnModeService);
  protected readonly picked = signal<Record<number, number>>({});

  protected score(): number {
    const p = this.picked();
    return this.questions().filter((q, i) => p[i] === q.answer).length;
  }

  pick(question: number, option: number): void {
    this.picked.update((p) => ({ ...p, [question]: option }));
  }

  reset(): void {
    this.picked.set({});
  }
}
