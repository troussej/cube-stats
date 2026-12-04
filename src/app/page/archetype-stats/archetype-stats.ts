import { Component, computed, inject, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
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
import { ButtonModule } from 'primeng/button';
import { FieldsetModule } from 'primeng/fieldset';
import { TableModule } from 'primeng/table';
import { DeckTag } from 'app/component/deck-tag/deck-tag';
import { Times } from '@primeicons/angular';
import { ColorComboStats } from 'app/component/color-combo-stats/color-combo-stats';
import { TabsModule } from 'primeng/tabs';

type ArchetypeTotals = { archetypes: Record<string, { drafts: number; wins: number; matches: number }>; total: number };

@Component({
  imports: [CardModule, SelectButtonModule, BaseChartDirective, FormsModule, ToggleSwitchModule, Settings, ButtonModule, DatePipe, RouterLink, FieldsetModule, TableModule, DeckTag, Times, ColorComboStats, TabsModule],
  selector: 'app-archetype-stats',
  styleUrl: './archetype-stats.css',
  templateUrl: './archetype-stats.html',
})
export class ArchetypeStats {

  public draftService = inject(DraftService);
  public config = inject(ConfigService).config;
  public settings = inject(SettingsService);
  public readonly currentYear = new Date().getFullYear();
  public readonly archetypeOptions = [...this.config.archetypes.macro.map(_.capitalize), 'Autres'];
  public readonly selectedArchetypes = signal<string[]>([]);

  public sortOrder = model<'winrate' | 'drafts'>('drafts');
  public actif = model<boolean>(false);

  public sortOrderOptions = [
    { label: 'Drafts', value: 'drafts' },
    { label: 'Winrate', value: 'winrate' },
  ];

  public cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

  public readonly filteredDecks = computed(() => {
    const year = this.settings.year();
    const players = this.settings.players();
    const useCutoff = year === this.currentYear && this.actif();
    const selectedArchetypes = this.selectedArchetypes();

    return _.chain(this.draftService.drafts())
      .filter(d => (year === null || moment(d.date).year() === year) &&
        (!useCutoff || moment(d.date).isAfter(this.cutoffDate)))
      .flatMap(draft => draft.players.map(player => ({ draft, player })))
      .filter(({ player }) => players.length === 0 || players.includes(player.name))
      .map(({ draft, player }) => ({
        draft,
        player,
        tags: extractDeckArchetypes(player.deck, this.config),
        wins: player.wins,
        matches: player.wins + player.losses + player.draws,
      }))
      .filter(deck => selectedArchetypes.length === 0 ||
        deck.tags.archetypes.some(archetype => selectedArchetypes.includes(archetype)))
      .value();
  });

  public readonly colorComboPlayers = computed(() => this.filteredDecks().map(deck => deck.player));

  public archetypesData = computed(() => this.getArchetypesData('themes'));
  public macroArchetypesData = computed(() => this.getArchetypesData('archetypes'));

  public toggleArchetype(archetype: string) {
    this.selectedArchetypes.update(selected => selected.includes(archetype)
      ? selected.filter(name => name !== archetype)
      : [...selected, archetype]);
  }

  private getArchetypesData(kind: 'themes' | 'archetypes'): ArchetypeTotals {
    const res: ArchetypeTotals = { archetypes: {}, total: this.filteredDecks().length };
    const selectedArchetypes = this.selectedArchetypes();

    return _.chain(this.filteredDecks())
      .reduce((acc, curr) => {
        new Set(curr.tags[kind]).forEach(archetype => {
          if (kind === 'archetypes' && selectedArchetypes.length > 0 && !selectedArchetypes.includes(archetype)) {
            return;
          }
          if (!acc.archetypes[archetype]) {
            acc.archetypes[archetype] = { drafts: 0, wins: 0, matches: 0 };
          }
          acc.archetypes[archetype].drafts++;
          acc.archetypes[archetype].wins += curr.wins;
          acc.archetypes[archetype].matches += curr.matches;
        });
        return acc;
      }, res)
      .value();
  }

  public chartData = computed(() => this.getChartData(this.archetypesData()));
  public macroChartData = computed(() => this.getChartData(this.macroArchetypesData()));

  private getChartData(totals: ArchetypeTotals) {
    const data = _.chain(totals.archetypes)
      .map((d, archetype) => ({
        archetype,
        drafts: d.drafts,
        winrate: d.matches > 0 ? Math.round((d.wins / d.matches) * 100) : 0,
      }))
      .sortBy(this.sortOrder(), 'asc')
      .value();


    const dataSet = {
      labels: data.map(item => item.archetype.replaceAll('_', ' ')),
      drafts: _.map(data, 'drafts'),
      winrates: _.map(data, 'winrate'),
    };
    return this.buildBarChartData(dataSet);
  }

  public buildBarChartData(dataSet: { labels: string[], drafts: number[], winrates: number[] }) {

    return {
      labels: dataSet.labels,
      datasets: [
        {
          label: 'Drafts',
          data: dataSet.drafts,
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

  public formatDraftsTooltip(value: number): string {
    const total = this.filteredDecks().length;
    const percentage = total > 0 ? Math.round(value / total * 100) : 0;
    return `Nb: ${value}/${total} (${percentage}%)`;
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
            if (context.datasetIndex == 0) {
              return this.formatDraftsTooltip(context.raw || 0);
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
