import { environment } from '../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Settlement {
  id: number;
  name: string;
  amount: number;
}

@Injectable({
  providedIn: 'root'
})
export class SettlementService {

  private apiUrl = `${environment.apiBaseUrl}/settlements`;

  constructor(private http: HttpClient) {}

  getSettlements(): Observable<Settlement[]> {
    return this.http.get<Settlement[]>(this.apiUrl);
  }
}