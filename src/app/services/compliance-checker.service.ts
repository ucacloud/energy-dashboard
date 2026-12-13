import { environment } from '../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ComplianceCheckerService {
  private apiUrl = `${environment.apiBaseUrl}/compliance-check`;

  constructor(private http: HttpClient) {}

  checkCompliance(logContent: string): Observable<any> {
    return this.http.post<any>(this.apiUrl, { logContent });
  }
}