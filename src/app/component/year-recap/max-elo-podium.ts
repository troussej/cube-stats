import { Component, computed, inject, input } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { PlayerService } from 'app/service/players.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-max-elo-podium',
  imports: [Podium],
  template: `<app-podium [title]="'ELO maximum atteint'" [podiumData]="podiumData()"></app-podium>`,
})
export class MaxEloPodium {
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
      .map(player => ({ player, maxElo: this.playersService.getMaxElo(player, startYear.toDate(), endYear.toDate()) }))
      .filter(data => !_.isNil(data.maxElo))
      .map(data => ({ player: data.player, elo: data.maxElo?.elo }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });
}
