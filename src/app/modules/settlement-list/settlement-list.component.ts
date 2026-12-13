import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { SettlementService, SettlementStatement, StatementLine } from '../../services/settlement.service';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { PageGuideComponent } from '../../learn/page-guide.component';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent, QuizQuestion } from '../../learn/quiz-card.component';
import { LearnModeService } from '../../learn/learn-mode.service';

type Load = { status: 'loading' } | { status: 'ok'; data: SettlementStatement } | { status: 'error' };

interface Group {
  category: string;
  lines: StatementLine[];
  subtotal: number;
}

@Component({
  selector: 'app-settlement-list',
  imports: [CurrencyPipe, DecimalPipe, PageHeaderComponent, PageGuideComponent, TermComponent, QuizCardComponent],
  templateUrl: './settlement-list.component.html',
  styleUrls: ['./settlement-list.component.css'],
})
export class SettlementListComponent {
  protected readonly learn = inject(LearnModeService);

  readonly state = toSignal(
    inject(SettlementService)
      .getStatement()
      .pipe(
        map((data): Load => ({ status: 'ok', data })),
        catchError(() => of<Load>({ status: 'error' })),
      ),
    { initialValue: { status: 'loading' } as Load },
  );

  readonly statement = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.data : null;
  });

  readonly groups = computed<Group[]>(() => {
    const lines = this.statement()?.lines ?? [];
    const order: string[] = [];
    const byCat = new Map<string, StatementLine[]>();
    for (const l of lines) {
      if (!byCat.has(l.category)) {
        byCat.set(l.category, []);
        order.push(l.category);
      }
      byCat.get(l.category)!.push(l);
    }
    return order.map((category) => {
      const ls = byCat.get(category)!;
      return { category, lines: ls, subtotal: ls.reduce((s, l) => s + l.amount, 0) };
    });
  });

  readonly total = computed(() => this.groups().reduce((s, g) => s + g.subtotal, 0));
  readonly credits = computed(() => (this.statement()?.lines ?? []).filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0));
  readonly charges = computed(() => (this.statement()?.lines ?? []).filter((l) => l.amount < 0).reduce((s, l) => s + l.amount, 0));

  readonly dayLabel = computed(() => {
    const d = this.statement()?.operatingDay;
    return d
      ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
      : '';
  });

  readonly expanded = signal<number | null>(null);

  toggle(line: StatementLine): void {
    this.expanded.update((id) => (id === line.id ? null : line.id));
  }

  abs(v: number): number {
    return Math.abs(v);
  }

  readonly quiz: QuizQuestion[] = [
    {
      prompt: 'Load used 62 MWh more than its Day-Ahead schedule. Which charge type captures that?',
      options: ['Day-Ahead Asset Energy', 'Real-Time Asset Energy', 'Revenue Neutrality Uplift'],
      answer: 1,
      explain: 'Deviations from Day-Ahead schedules settle in Real-Time, at Real-Time LMPs.',
    },
    {
      prompt: 'Why does a TCR show up as a credit on a day with heavy congestion?',
      options: [
        'TCRs pay the Day-Ahead congestion difference between sink and source',
        'SPP refunds congestion to everyone automatically',
        'TCRs are a fee for using transmission',
      ],
      answer: 0,
      explain: 'A TCR is a financial hedge. When congestion raises the sink\'s MCC relative to the source, the TCR holder is paid the difference.',
    },
    {
      prompt: 'What is a make-whole payment distribution charge?',
      options: [
        'A penalty for missing a schedule',
        'Your share of payments to generators that didn\'t recover their offer costs',
        'A refund of transmission fees',
      ],
      answer: 1,
      explain: 'When SPP commits a unit that doesn\'t earn enough from LMPs to cover its offer, it is made whole. That cost is spread across participants.',
    },
  ];
}
