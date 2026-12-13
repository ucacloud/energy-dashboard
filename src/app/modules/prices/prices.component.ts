import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  LiveLmpService,
  LmpSnapshot,
  LoadState,
  SortKey,
  SortState,
  filterAndSort,
  hubLabel,
  nextSort,
  summarize,
} from '../../services/live-lmp.service';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { PageGuideComponent } from '../../learn/page-guide.component';
import { formatCpt } from '../../shared/time';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent, QuizQuestion } from '../../learn/quiz-card.component';

@Component({
  selector: 'app-prices',
  imports: [DecimalPipe, PageHeaderComponent, PageGuideComponent, TermComponent, QuizCardComponent],
  templateUrl: './prices.component.html',
  styleUrls: ['./prices.component.css'],
})
export class PricesComponent {
  readonly state = toSignal(inject(LiveLmpService).latest$, {
    initialValue: { status: 'loading' } as LoadState<LmpSnapshot>,
  });

  readonly snapshot = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.data : null;
  });
  readonly rows = computed(() => this.snapshot()?.rows ?? []);
  readonly summary = computed(() => summarize(this.rows()));
  readonly northHub = computed(() => this.rows().find((r) => r.location === 'SPPNORTH_HUB') ?? null);

  readonly query = signal('');
  readonly sort = signal<SortState>({ key: 'location', dir: 'asc' });
  readonly view = computed(() => filterAndSort(this.rows(), this.query(), this.sort()));

  readonly hubLabel = hubLabel;
  readonly formatCpt = formatCpt;

  setSort(key: SortKey): void {
    this.sort.update((s) => nextSort(s, key));
  }

  sortIndicator(key: SortKey): string {
    const s = this.sort();
    return s.key !== key ? '' : s.dir === 'asc' ? '▲' : '▼';
  }

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  readonly quiz: QuizQuestion[] = [
    {
      prompt: 'How often does SPP calculate a new real-time LMP for each location?',
      options: ['Every 5 minutes', 'Every 15 minutes', 'Every hour'],
      answer: 0,
      explain: 'The Real-Time Balancing Market dispatches and prices on 5-minute intervals. Day-Ahead prices are hourly.',
    },
    {
      prompt: 'Several locations show negative LMPs while others are positive. What is the most common cause in SPP?',
      options: [
        'High natural gas prices',
        'A binding transmission constraint trapping low-cost (often wind) generation',
        'A settlement adjustment from a prior day',
      ],
      answer: 1,
      explain:
        'When cheap generation can\'t get out of an area because a constraint binds, the congestion component (MCC) there turns strongly negative and can pull the LMP below zero.',
    },
    {
      prompt: 'What does the SPP North Hub price represent?',
      options: [
        'The price at a single power plant in the north',
        'A trading-hub price built from a defined set of pricing nodes, used as a reference for trades',
        'The Day-Ahead price for the northern zone',
      ],
      answer: 1,
      explain: 'Hubs average a defined set of pricing nodes, which makes them stable reference prices for bilateral trades and hedges.',
    },
  ];
}
