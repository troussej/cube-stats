import { Component, computed, inject, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToggleSwitchModule } from 'primeng/toggleswitch';

import { CardModule } from 'primeng/card';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { ChartConfiguration } from 'chart.js';
import _ from 'lodash';
import moment from 'moment';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { SelectButtonModule } from 'primeng/selectbutton';
import { BaseChartDirective } from 'ng2-charts';
import { extractDeckArchetypes } from 'app/model/deck-archetypes';
import { Settings } from 'app/component/settings/settings';
import { SettingsService } from 'app/service/settings.service';

type ArchetypeTotals = { archetypes: Record<string, { wins: number; matches: number }>; total: number };

@Component({
  imports: [CardModule, SelectButtonModule, BaseChartDirective, FormsModule, ToggleSwitchModule, Settings],
  selector: 'app-archetype-stats',
  styleUrl: './archetype-stats.css',
  templateUrl: './archetype-stats.html',
})
export class ArchetypeStats {

  public draftService = inject(DraftService);
  public config = inject(ConfigService).config;
  public settings = inject(SettingsService);
  public readonly currentYear = new Date().getFullYear();

  public sortOrder = model<'winrate' | 'occurences'>('occurences');
  public actif = model<boolean>(true);

  public sortOrderOptions = [
    { label: 'Occurences', value: 'occurences' },
    { label: 'Winrate', value: 'winrate' },
  ];

  public cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

  public archetypesData = computed(() => this.getArchetypesData(deck => this.extractArchetypes(deck)));
  public macroArchetypesData = computed(() => this.getArchetypesData(deck => this.extractMacroArchetypes(deck)));

  private getArchetypesData(extract: (deck: string) => string[]): ArchetypeTotals {
    const res: ArchetypeTotals = { archetypes: {}, total: 0 };
    const year = this.settings.year();
    const players = this.settings.players();
    const useCutoff = year === this.currentYear && this.actif();

    return _.chain(this.draftService.drafts())
      .filter(d => (year === null || moment(d.date).year() === year) &&
        (!useCutoff || moment(d.date).isAfter(this.cutoffDate)))
      .flatMap(d => d.players)
      .filter(p => players.length === 0 || players.includes(p.name))
      .map(p => ({
        archetypes: extract(p.deck),
        wins: p.wins,
        matches: p.wins + p.losses + p.draws,
      }))
      .reduce((acc, curr) => {
        curr.archetypes.forEach(archetype => {
          if (!acc.archetypes[archetype]) {
            acc.archetypes[archetype] = { wins: 0, matches: 0 };
          }
          acc.archetypes[archetype].wins += curr.wins;
          acc.archetypes[archetype].matches += curr.matches;
          acc.total += curr.matches;
        });
        return acc;
      }, res)
      .value()

  }

  extractArchetypes(deckName: string): string[] {
    return extractDeckArchetypes(deckName, this.config).themes;
  }

  private extractMacroArchetypes(deckName: string): string[] {
    return extractDeckArchetypes(deckName, this.config).archetypes;
  }

  public chartData = computed(() => this.getChartData(this.archetypesData()));
  public macroChartData = computed(() => this.getChartData(this.macroArchetypesData()));

  private getChartData(totals: ArchetypeTotals) {
    const data = _.chain(totals.archetypes)
      .map((d, archetype) => ({
        archetype,
        occurences: d.matches,
        winrate: d.matches > 0 ? Math.round((d.wins / d.matches) * 100) : 0,
      }))
      .sortBy(this.sortOrder(), 'asc')
      .value();


    const dataSet = {
      labels: data.map(item => item.archetype.replaceAll('_', ' ')),
      occurences: _.map(data, 'occurences'),
      winrates: _.map(data, 'winrate'),
    };
    return this.buildBarChartData(dataSet);
  }

  public buildBarChartData(dataSet: { labels: string[], occurences: number[], winrates: number[] }) {

    return {
      labels: dataSet.labels,
      datasets: [
        {
          label: 'Occurences',
          data: dataSet.occurences,
          //  borderColor: '#fff',
          // borderWidth: 1,
          backgroundColor: Object.values(this.config.colors),
          borderRadius: 5,
          yAxisID: 'y',
        },
        {
          label: 'Winrate',
          data: dataSet.winrates,
          borderColor: '#fff',
          borderWidth: 1,
          backgroundColor: '#222',
          borderRadius: 5,
          yAxisID: 'percent',
        }
      ]
    };
  }


  public plugins: ChartConfiguration['plugins'] = [ChartDataLabels];

  public optionsBar: ChartConfiguration['options'] = {

    responsive: true,
    maintainAspectRatio: false,
    borderColor: '#18181b',

    plugins: {
      legend: {
        display: true
      },
      title: {
        display: false,
      },
      datalabels: {
        display: true,
        anchor: 'end',
        align: 'end',
        font: {
          size: 10,
        },

        formatter: (value: number, context: any) => {
          if (context.datasetIndex == 0) {
            return value;
          }
          return value + "%";
        },

        color: '#fff',
      },
      tooltip: {
        mode: 'index',
        callbacks: {
          label: (context: any) => {
            if (context.datasetIndex == 0) { // occurences
              const value = context.raw || 0;
              const total = context.chart.data.datasets[0].data.reduce((acc: number, val: number) => acc + val, 0);
              return `Nb: ${value}/${total} (${((value / total) * 100).toFixed(0)}%)`;
            } else { // winrate
              const value = context.raw || 0;
              return `Winrate: ${value}%`;
            }
          }
        }
      }
    },
    scales: {

      percent: {
        type: 'linear',
        position: 'right',
        min: 0,
        max: 100,
        ticks: {
          callback: (value) => value + '%'
        }
      }
    }
  };
}
