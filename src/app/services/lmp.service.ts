import { environment } from '../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LmpData {
  node: string;
  timestamp: string;
  lmp: number;
  energy: number;
  congestion: number;
  loss: number;
}

export interface LmpComparisonData {
  timestamp: string;
  node: string;
  dayAhead: number;
  realTime: number;
}

@Injectable({
  providedIn: 'root',
})
export class LmpService {
  private baseUrl = environment.apiBaseUrl;
  private lmpUrl = `${this.baseUrl}/lmp`;
  private comparisonUrl = `${this.baseUrl}/lmp-comparison`;
  
  constructor(private http: HttpClient) {}

  getLmpData(): Observable<LmpData[]> {
    return this.http.get<LmpData[]>(this.lmpUrl);
  }

  getLmpComparisonData(): Observable<LmpComparisonData[]> {
  return this.http.get<LmpComparisonData[]>(this.comparisonUrl);
}
}
