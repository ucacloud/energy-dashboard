import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent, QuizQuestion } from '../../learn/quiz-card.component';
import { GLOSSARY, GlossaryKey } from '../../learn/glossary';
import { LiveLmpService, LmpSnapshot, LoadState, summarize } from '../../services/live-lmp.service';
import { formatCpt } from '../../shared/time';

interface DeskStep {
  when: string;
  title: string;
  text: string;
  path: string;
  link: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [DecimalPipe, RouterLink, PageHeaderComponent, TermComponent, QuizCardComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent {
  readonly state = toSignal(inject(LiveLmpService).latest$, {
    initialValue: { status: 'loading' } as LoadState<LmpSnapshot>,
  });
  readonly snapshot = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.data : null;
  });
  readonly summary = computed(() => summarize(this.snapshot()?.rows ?? []));
  readonly north = computed(() => this.summary().hubs.find((h) => h.location === 'SPPNORTH_HUB') ?? null);
  readonly south = computed(() => this.summary().hubs.find((h) => h.location === 'SPPSOUTH_HUB') ?? null);
  readonly asOf = computed(() => formatCpt(this.snapshot()?.intervalEnd, false));

  /** Plain-English read of the hub spread. */
  readonly hubRead = computed(() => {
    const n = this.north();
    const s = this.south();
    if (!n || !s) return null;
    const gap = s.lmp - n.lmp;
    if (Math.abs(gap) < 3) return 'The two hubs are close together, so congestion between north and south is light right now.';
    const higher = gap > 0 ? 'South' : 'North';
    return `${higher} Hub is $${Math.abs(gap).toFixed(2)} higher. A gap that size usually means a transmission constraint is separating the two regions.`;
  });

  readonly steps: DeskStep[] = [
    {
      when: 'Day before',
      title: 'Review Day-Ahead results',
      text: 'The Day-Ahead market clears hourly prices for the next operating day. Analysts check them for anything unusual before the day starts.',
      path: '/lmp-comparison',
      link: 'DA vs RT Comparison',
    },
    {
      when: 'All day',
      title: 'Watch real-time prices',
      text: 'New prices post every 5 minutes. Keep an eye on the hubs, price spikes and negative prices.',
      path: '/prices',
      link: 'Prices',
    },
    {
      when: 'When something looks odd',
      title: 'Find the driver',
      text: 'Split the price into energy, congestion and losses to tell a system-wide move from a local constraint.',
      path: '/lmp-breakdown',
      link: 'LMP Breakdown',
    },
    {
      when: 'Next morning',
      title: 'Explain the spread',
      text: 'Compare what Day-Ahead expected with what Real-Time delivered, hour by hour, and explain the biggest gaps.',
      path: '/lmp-comparison',
      link: 'DA vs RT Comparison',
    },
    {
      when: 'Days later',
      title: 'Check the bill',
      text: 'Settlement statements turn all of this into charges and credits. Each line is checked against the participant\'s own records.',
      path: '/settlements',
      link: 'Settlements',
    },
  ];

  readonly terms: GlossaryKey[] = ['LMP', 'MEC', 'MCC', 'MLC', 'DA', 'RT', 'TCR'];
  readonly glossary = GLOSSARY;

  readonly quiz: QuizQuestion[] = [
    {
      prompt: 'In SPP, an LMP is made up of which components?',
      options: ['Energy + Congestion + Losses', 'Energy + Capacity + Reserves', 'Day-Ahead + Real-Time'],
      answer: 0,
      explain: 'LMP = MEC + MCC + MLC. Capacity and reserves are priced separately.',
    },
    {
      prompt: 'Two nodes have different LMPs in the same interval. Which component cannot be the cause?',
      options: ['Congestion (MCC)', 'Losses (MLC)', 'Energy (MEC)'],
      answer: 2,
      explain: 'The energy component is the same at every node in an interval, so price separation comes from congestion and losses.',
    },
  ];
}
