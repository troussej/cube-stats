import { Component, computed, inject, input } from '@angular/core';
import { PlayerService } from 'app/service/players.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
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
  public yearDateRange = inject(YearDateRangeService);

  public year = input.required<number | null>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const range = this.yearDateRange.getRange(this.year(), this.actif());
    const { startDate, activeStartDate, endDate } = range;
    const activePlayers = this.playersService.playersActifs(activeStartDate, endDate);

    return _.chain(activePlayers)
      .map(player => ({ player, elos: this.playersService.getElos(player, moment(startDate), moment(endDate)) }))
      .map(data => ({ player: data.player, average: Math.round(_.meanBy(data.elos, e => e.elo)) }))
      .filter(data => !_.isNil(data.average))
      .orderBy(['average'], ['desc'])
      .map(({ player, average }, index) => new PodiumData(player, index + 1, average!))
      .value();
  });
}
