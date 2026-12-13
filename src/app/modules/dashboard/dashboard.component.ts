import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent, QuizQuestion } from '../../learn/quiz-card.component';

interface ModuleCard {
  title: string;
  path: string;
  description: string;
  status: 'live' | 'sample';
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, PageHeaderComponent, TermComponent, QuizCardComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent {
  readonly modules: ModuleCard[] = [
    {
      title: 'Prices',
      path: '/prices',
      description: 'Latest real-time LMPs across SPP settlement locations, with hub prices.',
      status: 'live',
    },
    {
      title: 'LMP Breakdown',
      path: '/lmp-breakdown',
      description: 'Each real-time LMP split into its energy, congestion and loss components.',
      status: 'live',
    },
    {
      title: 'DA vs RT Comparison',
      path: '/lmp-comparison',
      description: 'Day-Ahead against Real-Time prices for any hub or location, hour by hour.',
      status: 'live',
    },
    {
      title: 'Settlements',
      path: '/settlements',
      description: 'A sample daily statement for a fictional participant, by charge type.',
      status: 'sample',
    },
  ];

  readonly quiz: QuizQuestion[] = [
    {
      prompt: 'In SPP, an LMP is made up of which components?',
      options: [
        'Energy + Congestion + Losses',
        'Energy + Capacity + Reserves',
        'Day-Ahead + Real-Time',
      ],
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
