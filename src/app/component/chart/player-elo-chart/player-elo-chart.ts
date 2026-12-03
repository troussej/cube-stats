import { Component, computed, inject, input } from '@angular/core';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { DraftService } from 'app/service/drafts.service';
import _ from 'lodash';
import { Play } from '@primeicons/angular';
import { PlayerService } from 'app/service/players.service';
import { Debug } from 'app/component/debug/debug';
import { PlayerEloChange } from 'app/model/model';
import moment from 'moment';

@Component({
  imports: [BaseChartDirective, Debug],
  selector: 'app-player-elo-chart',
  styleUrl: './player-elo-chart.css',
  templateUrl: './player-elo-chart.html',
})
export class PlayerEloChart {
  public draftStoreService = inject(DraftService);
  public playerService = inject(PlayerService);

  public players = input.required<string[]>();
  public year = input<number | null>(null);

  public plugins: ChartConfiguration['plugins'] = [];

  private draftsForYear = computed(() => {
    const year = this.year();
    return _.chain(this.draftStoreService.drafts())
      .filter(draft => year === null || moment(draft.date).year() === year)
      .orderBy(['date'], ['asc'])
      .value();
  });

  options = computed<ChartConfiguration['options']>(() => {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: this.players().length > 1
        },
        title: {
          display: false,
        }
      },
      scales: {
        elo: {
          type: 'linear',
          display: true,
          position: 'left',
        }
      }
    };
  });

  public dateLabels = computed<string[]>(() => {
    return this.draftsForYear().map(draft => draft.id);
  });

  public buildEloData = computed<(name: string) => number[]>(() => {

    return (name: string) => {

      const dates = this.draftsForYear().map(draft => draft.date.toLocaleDateString());

      const dateToElo = _.chain(this.playerService.playersElo())
        .filter({ player: name })
        .orderBy(['match.date'], ['asc'])
        .groupBy((c: PlayerEloChange) => c.match.date.toLocaleDateString())
        .mapValues((changesOfPlayerByDate, date) => {

          return _.maxBy(changesOfPlayerByDate, 'match.round')?.elo ?? 0;
        })
        .value();

      return _.chain(dates)
        .map((date) => {
          return dateToElo[date];
        })
        .value();


    };
  });


  public buildDataSet(chartData: any, player: string) {
    return {
      label: player,
      data: chartData,
      yAxisID: 'elo',
      cubicInterpolationMode: 'monotone',
      fill: false,
      spanGaps: true

    };
  }



  public data = computed<ChartConfiguration['data']>(() => {

    return {
      labels: this.dateLabels(),
      datasets: _.map(this.players(), player => this.buildDataSet(this.buildEloData()(player), player))
    }

  });

}
