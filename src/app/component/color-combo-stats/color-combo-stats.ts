import { Component, computed, inject, input } from '@angular/core';
import { extractColorInfo } from 'app/model/deck-colors';
import { DraftPlayer } from 'app/model/model';
import { ConfigService } from 'app/service/config.service';
import { ChartConfiguration } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import _ from 'lodash';
import { BaseChartDirective } from 'ng2-charts';

@Component({
  selector: 'app-color-combo-stats',
  imports: [BaseChartDirective],
  templateUrl: './color-combo-stats.html',
})
export class ColorComboStats {
  readonly players = input.required<DraftPlayer[]>();
  readonly config = inject(ConfigService).config;
  readonly sortOrder = input<'winrate' | 'drafts'>('drafts');
  readonly fillHeight = input(false);

  readonly chartData = computed(() => {
    const totals = new Map<string, { drafts: number; matches: number; wins: number }>();
    for (const player of this.players()) {
      const colors = extractColorInfo(player.deck, this.config).colors;
      if (colors.length === 0) {
        continue;
      }

      const key = colors.join('');
      const total = totals.get(key) ?? { drafts: 0, matches: 0, wins: 0 };
      total.drafts++;
      total.matches += player.wins + player.losses + player.draws;
      total.wins += player.wins;
      totals.set(key, total);
    }

    const data = _.sortBy([...totals.entries()].map(([key, total]) => ({
      combo: this.config.colorOrder[key as keyof typeof this.config.colorOrder] || key,
      drafts: total.drafts,
      winrate: total.matches > 0 ? Math.round(total.wins / total.matches * 100) : 0,
    })), this.sortOrder());

    return {
      labels: data.map(item => item.combo),
      datasets: [
        {
          label: 'Drafts',
          data: data.map(item => item.drafts),
          backgroundColor: Object.values(this.config.colors),
          borderRadius: 5,
          yAxisID: 'y',
        },
        {
          label: 'Winrate',
          data: data.map(item => item.winrate),
          borderColor: '#fff',
          borderWidth: 1,
          backgroundColor: '#222',
          borderRadius: 5,
          yAxisID: 'percent',
        },
      ],
    };
  });

  readonly chartDescription = computed(() => {
    const chart = this.chartData();
    return chart.labels.length > 0
      ? chart.labels.map((label, index) =>
        `${label} : ${chart.datasets[0].data[index]} drafts, ${chart.datasets[1].data[index]}% de victoire`).join('; ')
      : 'Aucune combinaison de couleurs pour les filtres sélectionnés.';
  });

  readonly plugins: ChartConfiguration<'bar'>['plugins'] = [ChartDataLabels];
  readonly options = computed<ChartConfiguration<'bar'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: !this.fillHeight(),
    borderColor: '#18181b',
    plugins: {
      legend: { display: true },
      title: { display: false },
      datalabels: {
        display: true,
        anchor: 'end',
        align: 'end',
        font: { size: 10 },
        formatter: (value: number, context) => context.datasetIndex === 0 ? value : `${value}%`,
        color: '#fff',
      },
      tooltip: {
        mode: 'index',
        callbacks: {
          label: context => {
            const value = typeof context.raw === 'number' ? context.raw : 0;
            if (context.datasetIndex === 0) {
              const total = this.players().length;
              const percentage = total > 0 ? Math.round(value / total * 100) : 0;
              return `Nb: ${value} (${percentage}%)`;
            }
            return `Winrate: ${value}%`;
          },
        },
      },
    },
    scales: {
      percent: {
        type: 'linear',
        position: 'right',
        min: 0,
        max: 100,
        ticks: { callback: value => `${value}%` },
      },
    },
  }));
}
