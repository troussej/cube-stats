import { Component, computed, inject, input } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { PlayerService } from 'app/service/players.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-elo-gap-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Meilleure progression'" [podiumData]="podiumData()"></app-podium>`,
})
export class EloGapPodium {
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

    return _.chain(this.playersService.players())
      .map(player => ({ player, lastElo: this.playersService.getLatestElo(player) }))
      .filter(data => moment(data.lastElo?.game.date).isAfter(cutoffDate))
      .map(player => ({ player: player.player, elo: this.playersService.getEloGap(player.player, startYear.toDate(), endYear.toDate()) }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });
}
