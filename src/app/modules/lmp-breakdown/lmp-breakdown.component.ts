import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  LiveLmpService,
  LmpRow,
  LmpSnapshot,
  LoadState,
  SortKey,
  SortState,
  filterAndSort,
  nextSort,
} from '../../services/live-lmp.service';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { PageGuideComponent } from '../../learn/page-guide.component';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent, QuizQuestion } from '../../learn/quiz-card.component';
import { LearnModeService } from '../../learn/learn-mode.service';

interface Part {
  key: 'mec' | 'mcc' | 'mlc';
  label: string;
  value: number;
}

@Component({
  selector: 'app-lmp-breakdown',
  imports: [DecimalPipe, PageHeaderComponent, PageGuideComponent, TermComponent, QuizCardComponent],
  templateUrl: './lmp-breakdown.component.html',
  styleUrls: ['./lmp-breakdown.component.css'],
})
export class LmpBreakdownComponent {
  protected readonly learn = inject(LearnModeService);

  readonly state = toSignal(inject(LiveLmpService).latest$, {
    initialValue: { status: 'loading' } as LoadState<LmpSnapshot>,
  });
  readonly snapshot = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.data : null;
  });
  readonly rows = computed(() => this.snapshot()?.rows ?? []);

  readonly query = signal('');
  readonly sort = signal<SortState>({ key: 'mcc', dir: 'desc' });
  readonly view = computed(() => filterAndSort(this.rows(), this.query(), this.sort()));

  private readonly selectedName = signal<string | null>(null);
  readonly selected = computed<LmpRow | null>(() => {
    const rows = this.rows();
    const name = this.selectedName() ?? 'SPPNORTH_HUB';
    return rows.find((r) => r.location === name) ?? rows[0] ?? null;
  });

  readonly parts = computed<Part[]>(() => {
    const r = this.selected();
    if (!r) return [];
    return [
      { key: 'mec', label: 'Energy (MEC)', value: r.mec ?? 0 },
      { key: 'mcc', label: 'Congestion (MCC)', value: r.mcc ?? 0 },
      { key: 'mlc', label: 'Losses (MLC)', value: r.mlc ?? 0 },
    ];
  });

  /** Bar scale: the largest absolute component sets 100%. */
  readonly scale = computed(() => Math.max(1, ...this.parts().map((p) => Math.abs(p.value))));

  readonly explanation = computed(() => {
    const r = this.selected();
    if (!r || r.mec == null || r.mcc == null || r.mlc == null) return [];
    const money = (v: number) => `$${Math.abs(v).toFixed(2)}`;
    const lines = [
      `The energy component is ${money(r.mec)}/MWh. It's the same at every location in this interval, so it explains the overall price level but not the differences between locations.`,
    ];
    if (Math.abs(r.mcc) < 0.5) {
      lines.push(`Congestion is close to zero, so no binding constraint is moving the price much here.`);
    } else if (r.mcc > 0) {
      lines.push(
        `Congestion adds ${money(r.mcc)}/MWh. This location is on the import side of at least one binding constraint, where serving more load would make congestion worse.`,
      );
    } else {
      lines.push(
        `Congestion subtracts ${money(r.mcc)}/MWh. This location is on the export side of a binding constraint: there's more low-cost supply here than the grid can move out.`,
      );
    }
    lines.push(
      r.mlc >= 0
        ? `Losses add ${money(r.mlc)}/MWh for the marginal transmission losses of serving load here.`
        : `Losses subtract ${money(r.mlc)}/MWh, which means extra injections here reduce system losses.`,
    );
    return lines;
  });

  select(row: LmpRow): void {
    this.selectedName.set(row.location);
  }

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

  barWidth(value: number): number {
    return (Math.abs(value) / this.scale()) * 50;
  }

  readonly quiz: QuizQuestion[] = [
    {
      prompt: 'A location has MEC $24.00, MCC -$10.00 and MLC -$1.00. What is its LMP?',
      options: ['$13.00', '$35.00', '$24.00'],
      answer: 0,
      explain: 'LMP = MEC + MCC + MLC = 24 - 10 - 1 = $13.00/MWh.',
    },
    {
      prompt: 'Which component should be identical at every location in the same interval?',
      options: ['MCC', 'MLC', 'MEC'],
      answer: 2,
      explain: 'The marginal energy component is system-wide. Congestion and losses vary by location.',
    },
    {
      prompt: 'A location\'s MCC is strongly positive. What does that suggest?',
      options: [
        'It sits on the import side of a binding constraint',
        'It is far from generation, so losses are high',
        'Energy is expensive everywhere in SPP',
      ],
      answer: 0,
      explain: 'Positive congestion means the constraint makes power more expensive to deliver to that location.',
    },
  ];
}
