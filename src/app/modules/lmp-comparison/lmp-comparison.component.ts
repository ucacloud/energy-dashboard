import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LmpService, LmpComparisonData } from '../../services/lmp.service';
import { Color, NgxChartsModule, ScaleType } from '@swimlane/ngx-charts';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { TermComponent } from '../../learn/term.component';
import { QuizCardComponent } from '../../learn/quiz-card.component';

@Component({
  selector: 'app-lmp-comparison',
  standalone: true,
  imports: [CommonModule, NgxChartsModule, PageHeaderComponent, TermComponent, QuizCardComponent],
  templateUrl: './lmp-comparison.component.html',
  styleUrls: ['./lmp-comparison.component.css'],
})
export class LmpComparisonComponent implements OnInit {
  comparisonData: LmpComparisonData[] | null = null;
  chartData: { name: string; series: { name: string; value: number }[] }[] = [];
  asOf: string | null = null;
  error = false;

  /** Quiet palette: DA solid tones, RT lighter partners, per location. */
  readonly colorScheme: Color = {
    name: 'emlt',
    selectable: true,
    group: ScaleType.Ordinal,
    domain: ['#0f766e', '#5eb3a9', '#1d4ed8', '#7fa2e8', '#b45309', '#e0a865'],
  };

  constructor(private lmpService: LmpService) {}

  ngOnInit(): void {
    this.lmpService.getLmpComparisonData().subscribe({
      next: (data) => this.formatChartData(data),
      error: (err) => {
        console.error('Failed to load LMP comparison data', err);
        this.error = true;
      },
    });
  }

  private formatChartData(data: LmpComparisonData[]): void {
    this.asOf = data.length
      ? data.map((d) => d.timestamp).reduce((a, b) => (new Date(a) > new Date(b) ? a : b))
      : null;

    const seriesMap: { [key: string]: { name: string; series: { name: string; value: number }[] } } = {};

    data.forEach(({ node, timestamp, dayAhead, realTime }) => {
    
      const dayAheadKey = `${node} - Day Ahead`;
      const realTimeKey = `${node} - Real Time`;

      if (!seriesMap[dayAheadKey]) {
        seriesMap[dayAheadKey] = { name: dayAheadKey, series: [] };
      }
      if (!seriesMap[realTimeKey]) {
        seriesMap[realTimeKey] = { name: realTimeKey, series: [] };
      }

      seriesMap[dayAheadKey].series.push({ name: timestamp, value: dayAhead });
      seriesMap[realTimeKey].series.push({ name: timestamp, value: realTime });
    });

    this.chartData = Object.values(seriesMap);

    this.chartData.forEach(seriesObj => {
      seriesObj.series.sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
    });
  }

  xAxisTickFormatting = (value: string) => {
    const date = new Date(value);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };
}