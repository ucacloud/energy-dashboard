import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, startWith, switchMap } from 'rxjs';
import { Color, NgxChartsModule, ScaleType } from '@swimlane/ngx-charts';
import { DaRtDay, DaRtService, HUBS, LoadState, hubLabel } from '../../services/live-lmp.service';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { PageGuideComponent } from '../../learn/page-guide.component';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent, QuizQuestion } from '../../learn/quiz-card.component';
import { LearnModeService } from '../../learn/learn-mode.service';

@Component({
  selector: 'app-lmp-comparison',
  imports: [DecimalPipe, NgxChartsModule, PageHeaderComponent, PageGuideComponent, TermComponent, QuizCardComponent],
  templateUrl: './lmp-comparison.component.html',
  styleUrls: ['./lmp-comparison.component.css'],
})
export class LmpComparisonComponent {
  private readonly api = inject(DaRtService);
  protected readonly learn = inject(LearnModeService);

  readonly hubs = HUBS;
  readonly hubLabel = hubLabel;
  /** null = let the backend pick the last complete operating day. */
  readonly date = signal<string | null>(null);
  readonly location = signal<string>('SPPNORTH_HUB');
  readonly maxDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());

  readonly state = toSignal(
    combineLatest([toObservable(this.date), toObservable(this.location)]).pipe(
      switchMap(([d, l]) => this.api.get(d, l).pipe(startWith({ status: 'loading' } as LoadState<DaRtDay>))),
    ),
    { initialValue: { status: 'loading' } as LoadState<DaRtDay> },
  );

  readonly day = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.data : null;
  });
  readonly hours = computed(() => this.day()?.hours ?? []);
  readonly locations = computed(() => this.day()?.locations ?? []);

  readonly dayLabel = computed(() => this.formatDay(this.day()?.date ?? null));

  formatDay(d: string | null): string {
    if (!d) return '';
    return new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', {
      timeZone: 'UTC',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  readonly stats = computed(() => {
    const both = this.hours().filter((h) => h.da != null && h.rt != null) as { da: number; rt: number; hourEnding: number }[];
    if (!both.length) return null;
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const spreads = both.map((h) => ({ he: h.hourEnding, v: h.rt - h.da }));
    const widest = spreads.reduce((a, b) => (Math.abs(b.v) > Math.abs(a.v) ? b : a));
    return {
      avgDa: avg(both.map((h) => h.da)),
      avgRt: avg(both.map((h) => h.rt)),
      avgSpread: avg(spreads.map((s) => s.v)),
      widest,
      rtAbove: spreads.filter((s) => s.v > 0).length,
      count: spreads.length,
    };
  });

  readonly chartData = computed(() => {
    const label = (he: number) => `HE${String(he).padStart(2, '0')}`;
    const hrs = this.hours();
    return [
      { name: 'Day-Ahead', series: hrs.filter((h) => h.da != null).map((h) => ({ name: label(h.hourEnding), value: h.da! })) },
      { name: 'Real-Time (hourly avg)', series: hrs.filter((h) => h.rt != null).map((h) => ({ name: label(h.hourEnding), value: h.rt! })) },
    ].filter((s) => s.series.length);
  });

  readonly colorScheme: Color = {
    name: 'dart',
    selectable: true,
    group: ScaleType.Ordinal,
    domain: ['#0f766e', '#b45309'],
  };

  onDate(event: Event): void {
    const v = (event.target as HTMLInputElement).value;
    this.date.set(v || null);
  }

  onLocation(event: Event): void {
    const v = (event.target as HTMLInputElement).value.trim().toUpperCase();
    if (v && (this.locations().includes(v) || !this.locations().length)) this.location.set(v);
  }

  spread(h: { da: number | null; rt: number | null }): number | null {
    return h.da != null && h.rt != null ? h.rt - h.da : null;
  }

  readonly quiz: QuizQuestion[] = [
    {
      prompt: 'A load-serving entity buys 100 MW in Day-Ahead at $30, then actually consumes 110 MW when Real-Time is $45. How is the extra 10 MW settled?',
      options: ['At the Day-Ahead price, $30', 'At the Real-Time price, $45', 'It isn\'t settled'],
      answer: 1,
      explain: 'Day-Ahead quantities settle at DA prices. Deviations from the DA schedule settle at Real-Time prices, so the extra 10 MW costs $45/MWh.',
    },
    {
      prompt: 'Real-Time is well above Day-Ahead for the evening peak. What is a likely cause?',
      options: [
        'Wind came in below forecast, so more expensive units had to run',
        'The Day-Ahead market cleared late',
        'Transmission losses were zero',
      ],
      answer: 0,
      explain: 'DA is cleared on forecasts. When wind or load differs from forecast in real time, more (or less) expensive generation is dispatched, opening a DA/RT spread.',
    },
    {
      prompt: 'Why might traders submit virtual bids and offers in the Day-Ahead market?',
      options: [
        'To physically deliver power',
        'To profit from expected DA/RT spreads, which tends to make the two prices converge',
        'To reserve transmission capacity',
      ],
      answer: 1,
      explain: 'Virtual transactions settle on the DA/RT difference only. Arbitrage by many participants pushes DA prices toward expected RT prices.',
    },
  ];
}
