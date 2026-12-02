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
  public podiumSize = 3;

  public podiumData = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');

    return _.chain(this.playersService.players())
      .map(player => ({ player, elo: this.playersService.getEloGap(player, startYear.toDate(), endYear.toDate()) }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });
}
