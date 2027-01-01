import { Component, computed, inject, input } from '@angular/core';
import { PlayerService } from 'app/service/players.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';

@Component({
  selector: 'app-elo-gap-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Meilleure progression'" [podiumData]="podiumData()"></app-podium>`,
})
export class EloGapPodium {
  public playersService = inject(PlayerService);
  public yearDateRange = inject(YearDateRangeService);

  public year = input.required<number | null>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const { startDate, activeStartDate, endDate } = this.yearDateRange.getRange(this.year(), this.actif());
    const activePlayers = this.playersService.playersActifs(activeStartDate, endDate);

    return _.chain(activePlayers)
      .map(player => ({ player, ...this.playersService.getBestEloGap(player, startDate, endDate) }))
      .orderBy(['gap'], ['desc'])
      .map(({ player, gap }, index) => new PodiumData(player, index + 1, gap))
      .value();
  });
}
