import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { LearnModeService } from '../learn/learn-mode.service';
import { LearnPanelComponent } from '../learn/learn-panel.component';

interface NavItem {
  label: string;
  path: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LearnPanelComponent],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.css'],
})
export class LayoutComponent {
  protected readonly learn = inject(LearnModeService);
  protected readonly menuOpen = signal(false);
  protected readonly clock = signal(formatCentral(new Date()));

  protected readonly nav: NavGroup[] = [
    { label: 'Overview', items: [{ label: 'Home', path: '/' }] },
    {
      label: 'Markets',
      items: [
        { label: 'Prices', path: '/prices' },
        { label: 'LMP Breakdown', path: '/lmp-breakdown' },
        { label: 'DA vs RT Comparison', path: '/lmp-comparison' },
      ],
    },
    { label: 'Settlements', items: [{ label: 'Statements', path: '/settlements' }] },
    { label: 'Tools', items: [{ label: 'Compliance Checker', path: '/compliance-checker' }] },
  ];

  constructor() {
    const timer = setInterval(() => this.clock.set(formatCentral(new Date())), 15_000);
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => clearInterval(timer));

    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }
}

/** Market clock: SPP runs on Central Prevailing Time. */
function formatCentral(d: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}
