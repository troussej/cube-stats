import { Component, computed, inject, input } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { PlayerService } from 'app/service/players.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-average-elo-podium',
  imports: [Podium],
  template: `<app-podium [title]="'ELO moyen'" [podiumData]="podiumData()"></app-podium>`,
})
export class AverageEloPodium {
  public playersService = inject(PlayerService);
  public config = inject(ConfigService).config;

  public year = input.required<number>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = this.actif()
      ? moment().add(-1 * this.config.nbMoisActif, 'months')
      : startYear;

    const activePlayers = this.playersService.playersActifs(cutoffDate.toDate(), endYear.toDate());

    return _.chain(activePlayers)
      .map(player => ({ player, elos: this.playersService.getElos(player, startYear, endYear) }))
      .map(data => ({ player: data.player, average: Math.round(_.meanBy(data.elos, e => e.elo)) }))
      .filter(data => !_.isNil(data.average))
      .orderBy(['average'], ['desc'])
      .map(({ player, average }, index) => new PodiumData(player, index + 1, average!))
      .value();
  });
}
