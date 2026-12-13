import { environment } from '../../environments/environment';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface StatementLine {
  id: number;
  category: string;
  chargeType: string;
  quantityMwh: number | null;
  price: number | null;
  /** Positive = credit to the participant, negative = charge. */
  amount: number;
  how: string;
}

export interface SettlementStatement {
  sample: boolean;
  participant: string;
  assets: string;
  operatingDay: string;
  statementType: string;
  currency: string;
  signConvention: string;
  note: string;
  lines: StatementLine[];
}

@Injectable({
  providedIn: 'root',
})
export class SettlementService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/settlements/statement`;

  getStatement(): Observable<SettlementStatement> {
    return this.http.get<SettlementStatement>(this.apiUrl);
  }
}
