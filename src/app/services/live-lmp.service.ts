import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EMPTY, Observable, catchError, distinctUntilChanged, expand, map, of, scan, shareReplay, switchMap, timer } from 'rxjs';
import { environment } from '../../environments/environment';

export interface LmpRow {
  location: string;
  pnode: string;
  lmp: number;
  mec: number | null;
  mcc: number | null;
  mlc: number | null;
}

export type DataSource = 'live' | 'stale' | 'sample';

export interface LmpSnapshot {
  source: DataSource;
  market: 'RTBM';
  intervalMinutes: number;
  intervalEnd: string | null;
  fetchedAt: string;
  sourceUrl: string;
  rows: LmpRow[];
}

export type LoadState<T> = { status: 'loading' } | { status: 'ok'; data: T } | { status: 'error' };

export const HUBS = ['SPPNORTH_HUB', 'SPPSOUTH_HUB'] as const;
const REFRESH_MS = 5 * 60 * 1000;
/** How often, and how many times, to ask again while Real-Time is still loading (about 4 minutes). */
const RT_POLL_MS = 3000;
const RT_MAX_POLLS = 80;

/**
 * Latest SPP real-time LMPs by settlement location, from our backend
 * (which pulls SPP's public file every 5 minutes). Shared by every page
 * and refreshed every 5 minutes. A failed refresh keeps the last good data.
 */
@Injectable({ providedIn: 'root' })
export class LiveLmpService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/lmp/latest`;

  readonly latest$: Observable<LoadState<LmpSnapshot>> = timer(0, REFRESH_MS).pipe(
    switchMap(() =>
      this.http.get<LmpSnapshot>(this.url).pipe(
        map((data): LoadState<LmpSnapshot> => ({ status: 'ok', data })),
        catchError(() => of<LoadState<LmpSnapshot>>({ status: 'error' })),
      ),
    ),
    scan((prev, next) => (next.status === 'error' && prev.status === 'ok' ? prev : next), {
      status: 'loading',
    } as LoadState<LmpSnapshot>),
    shareReplay({ bufferSize: 1, refCount: true }),
  );
}

export interface LmpSummary {
  count: number;
  average: number | null;
  min: LmpRow | null;
  max: LmpRow | null;
  negatives: number;
  hubs: LmpRow[];
}

export function summarize(rows: LmpRow[]): LmpSummary {
  if (!rows.length) return { count: 0, average: null, min: null, max: null, negatives: 0, hubs: [] };
  let min = rows[0];
  let max = rows[0];
  let sum = 0;
  let negatives = 0;
  for (const r of rows) {
    sum += r.lmp;
    if (r.lmp < min.lmp) min = r;
    if (r.lmp > max.lmp) max = r;
    if (r.lmp < 0) negatives++;
  }
  const hubs = HUBS.map((h) => rows.find((r) => r.location === h)).filter((r): r is LmpRow => !!r);
  return { count: rows.length, average: sum / rows.length, min, max, negatives, hubs };
}

export type SortKey = keyof Pick<LmpRow, 'location' | 'lmp' | 'mec' | 'mcc' | 'mlc'>;
export interface SortState {
  key: SortKey;
  dir: 'asc' | 'desc';
}

export function filterAndSort(rows: LmpRow[], query: string, sort: SortState): LmpRow[] {
  const q = query.trim().toUpperCase();
  const filtered = q ? rows.filter((r) => r.location.toUpperCase().includes(q) || r.pnode.toUpperCase().includes(q)) : rows;
  const factor = sort.dir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const av = a[sort.key];
    const bv = b[sort.key];
    if (typeof av === 'string' || typeof bv === 'string') return String(av).localeCompare(String(bv)) * factor;
    return ((av ?? -Infinity) - (bv ?? -Infinity)) * factor;
  });
}

export function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key === key) return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' };
  return { key, dir: key === 'location' ? 'asc' : 'desc' };
}

export function hubLabel(location: string): string {
  return location === 'SPPNORTH_HUB' ? 'SPP North Hub' : location === 'SPPSOUTH_HUB' ? 'SPP South Hub' : location;
}

/* ---------- Day-Ahead vs Real-Time ---------- */

export interface DaRtHour {
  intervalEnd: string;
  hourEnding: number;
  da: number | null;
  rt: number | null;
  rtIntervals: number;
}

export interface DaRtDay {
  source: DataSource;
  date: string;
  location: string;
  rtAvailable: boolean;
  /** Day-Ahead is ready but the backend is still reading SPP's Real-Time file. */
  rtPending?: boolean;
  /** Latest operating day with SPP's full-day RT file published (about 5 days back). */
  latestRtDate: string | null;
  fetchedAt: string;
  locations: string[];
  hours: DaRtHour[];
}

@Injectable({ providedIn: 'root' })
export class DaRtService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/lmp/da-rt`;

  /** Emits Day-Ahead prices first if Real-Time is still loading, then the full day. */
  get(date: string | null, location: string): Observable<LoadState<DaRtDay>> {
    const fetchDay = (day: string | null): Observable<LoadState<DaRtDay>> => {
      const params: Record<string, string> = { location, partial: '1' };
      if (day) params['date'] = day;
      return this.http.get<DaRtDay>(this.url, { params }).pipe(
        map((data): LoadState<DaRtDay> => ({ status: 'ok', data })),
        catchError(() => of<LoadState<DaRtDay>>({ status: 'error' })),
      );
    };
    return fetchDay(date).pipe(
      expand((s, i) =>
        s.status === 'ok' && s.data.rtPending && i < RT_MAX_POLLS
          ? timer(RT_POLL_MS).pipe(
              switchMap(() => fetchDay(s.data.date)),
              // A failed poll keeps the Day-Ahead prices on screen and tries again.
              map((next) => (next.status === 'error' ? s : next)),
            )
          : EMPTY,
      ),
      // Don't redraw the page for polls that bring nothing new.
      distinctUntilChanged((a, b) => a.status === 'ok' && b.status === 'ok' && !!a.data.rtPending && !!b.data.rtPending),
    );
  }
}
