import { Component, computed, inject, input } from '@angular/core';
import { PlayerService } from 'app/service/players.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';

@Component({
  selector: 'app-max-elo-podium',
  imports: [Podium],
  template: `<app-podium [title]="'ELO maximum atteint'" [podiumData]="podiumData()"></app-podium>`,
})
export class MaxEloPodium {
  public playersService = inject(PlayerService);
  public yearDateRange = inject(YearDateRangeService);

  public year = input.required<number | null>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const { startDate, activeStartDate, endDate } = this.yearDateRange.getRange(this.year(), this.actif());
    const activePlayers = this.playersService.playersActifs(activeStartDate, endDate);

    return _.chain(activePlayers)
      .map(player => ({ player, maxElo: this.playersService.getMaxElo(player, startDate, endDate) }))
      .filter(data => !_.isNil(data.maxElo))
      .map(data => ({ player: data.player, elo: data.maxElo?.elo }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });
}
