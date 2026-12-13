import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { SettlementService, Settlement } from '../../services/settlement.service';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent } from '../../learn/quiz-card.component';

type Load = { status: 'loading' } | { status: 'ok'; data: Settlement[] } | { status: 'error' };

@Component({
  selector: 'app-settlement-list',
  imports: [CurrencyPipe, PageHeaderComponent, TermComponent, QuizCardComponent],
  templateUrl: './settlement-list.component.html',
  styleUrls: ['./settlement-list.component.css'],
})
export class SettlementListComponent {
  private readonly settlementService = inject(SettlementService);

  readonly state = toSignal(
    this.settlementService.getSettlements().pipe(
      map((data): Load => ({ status: 'ok', data })),
      catchError(() => of<Load>({ status: 'error' })),
    ),
    { initialValue: { status: 'loading' } as Load },
  );

  readonly rows = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.data : [];
  });

  readonly total = computed(() => this.rows().reduce((sum, r) => sum + r.amount, 0));
}
