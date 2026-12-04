import { Component, computed, inject, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DraftService } from 'app/service/drafts.service';
import _ from 'lodash';
import { PanelModule } from "primeng/panel";
import { Debug } from "app/component/debug/debug";
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartTypeRegistry, Legend, Title, TooltipCallbacks, TooltipItem } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { CardModule } from 'primeng/card';
import { ConfigService } from 'app/service/config.service';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import moment from 'moment';
import { extractColorInfo } from 'app/model/deck-colors';
import { ColorComboStats } from 'app/component/color-combo-stats/color-combo-stats';
import { SelectButtonModule } from 'primeng/selectbutton';

@Component({
  imports: [PanelModule, BaseChartDirective, Debug, CardModule, FormsModule, ToggleSwitchModule, ColorComboStats, SelectButtonModule],
  selector: 'app-stats-couleurs',
  styleUrl: './stats-couleurs.css',
  templateUrl: './stats-couleurs.html',
})
export class StatsCouleurs {

  public draftService = inject(DraftService);
  public config = inject(ConfigService).config;

  public actif = model<boolean>(true);
  public sortOrder = model<'drafts' | 'winrate'>('drafts');
  public sortOrderOptions = [
    { label: 'Drafts', value: 'drafts' },
    { label: 'Winrate', value: 'winrate' },
  ];

  public colorComboPlayers = computed(() => {
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');
    return this.draftService.drafts()
      .filter(draft => !this.actif() || moment(draft.date).isAfter(cutoffDate))
      .flatMap(draft => draft.players);
  });

  public colorRepartitionStats = computed(() => {

    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    // for each color, compute the number of times it appears in decks for all drafts
    const stats = _.chain(this.draftService.drafts())
      .filter(d => !this.actif() || moment(d.date).isAfter(cutoffDate))
      .flatMap(d => d.players)
      .map(p => p.deck)
      .map(deck => extractColorInfo(deck, this.config))
      .reduce((acc, deck) => {

        acc.w += deck.w ? 1 : 0;
        acc.u += deck.u ? 1 : 0;
        acc.b += deck.b ? 1 : 0;
        acc.r += deck.r ? 1 : 0;
        acc.g += deck.g ? 1 : 0;
        acc.total += 1;
        return acc;
      }, {
        w: 0,
        u: 0,
        b: 0,
        r: 0,
        g: 0,
        total: 0
      })
      .value();
    const res = {
      W: [Math.round(stats.w / stats.total * 100)],
      U: [Math.round(stats.u / stats.total * 100)],
      B: [Math.round(stats.b / stats.total * 100)],
      R: [Math.round(stats.r / stats.total * 100)],
      G: [Math.round(stats.g / stats.total * 100)]
    };

    _.forEach(res, (value, key) => {
      value.push(100 - value[0]);
    });

    return res;
  });

  public buildPieChartData(dataSet: {
    W: number[];
    U: number[];
    B: number[];
    R: number[];
    G: number[];
  }) {

    return {
      labels: ['W', 'U', 'B', 'R', 'G'],
      datasets: [
        {
          label: 'W',
          backgroundColor: [this.config.colors.W, 'rgba(0,0,0,0)'],
          data: dataSet.W,
          //  backgroundColor: Object.values(this.config.colors),

        },
        {
          label: 'U',
          backgroundColor: [this.config.colors.U, 'rgba(0,0,0,0)'],
          data: dataSet.U,
        },
        {
          label: 'B',
          backgroundColor: [this.config.colors.B, 'rgba(0,0,0,0)'],
          data: dataSet.B,
        },
        {
          label: 'R',
          backgroundColor: [this.config.colors.R, 'rgba(0,0,0,0)'],
          data: dataSet.R,
        },
        {
          label: 'G',
          backgroundColor: [this.config.colors.G, 'rgba(0,0,0,0)'],
          data: dataSet.G,
        }
      ]
    };
  }

  public colorWinrateStats = computed(() => {
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');
    // for each color, compute the number of times it appears in decks for all drafts
    const stats = _.chain(this.draftService.drafts())
      .filter(d => !this.actif() || moment(d.date).isAfter(cutoffDate))
      .flatMap(d => d.players)
      .map(p => ({ deck: p.deck, wins: p.wins, matches: p.wins + p.losses + p.draws }))
      .map(data => ({ colorInfo: extractColorInfo(data.deck, this.config), wins: data.wins, matches: data.matches }))
      .reduce((acc, data) => {
        const colorInfo = data.colorInfo;
        acc.w += colorInfo.w ? data.wins : 0;
        acc.u += colorInfo.u ? data.wins : 0;
        acc.b += colorInfo.b ? data.wins : 0;
        acc.r += colorInfo.r ? data.wins : 0;
        acc.g += colorInfo.g ? data.wins : 0;
        acc.total += data.matches;
        acc.wTotal += colorInfo.w ? data.matches : 0;
        acc.uTotal += colorInfo.u ? data.matches : 0;
        acc.bTotal += colorInfo.b ? data.matches : 0;
        acc.rTotal += colorInfo.r ? data.matches : 0;
        acc.gTotal += colorInfo.g ? data.matches : 0;
        return acc;
      }, {
        w: 0,
        u: 0,
        b: 0,
        r: 0,
        g: 0,
        total: 0,
        wTotal: 0,
        uTotal: 0,
        bTotal: 0,
        rTotal: 0,
        gTotal: 0,

      })
      .value();

    const res = {
      W: [Math.round(stats.w / stats.wTotal * 100)],
      U: [Math.round(stats.u / stats.uTotal * 100)],
      B: [Math.round(stats.b / stats.bTotal * 100)],
      R: [Math.round(stats.r / stats.rTotal * 100)],
      G: [Math.round(stats.g / stats.gTotal * 100)]
    };
    _.forEach(res, (value, key) => {
      value.push(100 - value[0]);
    });
    return res;
  });

  public plugins: ChartConfiguration['plugins'] = [ChartDataLabels];

  public optionsPie: ChartConfiguration['options'] = {

    responsive: true,
    maintainAspectRatio: true,
    borderColor(context: any) {
      if (context.dataIndex === 1) {
        return 'transparent';
      }
      return '#18181b';

    },

    plugins: {
      legend: {
        display: false
      },
      title: {
        display: false,
      },
      datalabels: {
        display: true,

        formatter: (value: number, context: any) => {
          if (context.dataIndex === 1) {
            return '';
          }
          return value + "%";
        },

        color: '#000',
        font: {
          size: 11
        }
      },
      tooltip: {
        filter(e, index, array, data) {
          return e.dataIndex === 0;
        },
        callbacks: {
          title(tooltipItems) {
            return '';
          },
          label: (context: TooltipItem<keyof ChartTypeRegistry>) => {
            if (context.dataIndex === 1) {
              return '';
            }
            const value = context.raw || 0;
            return value + '%';

          }
        }
      }
    },
    scales: {


    }
  };

}
