import { Component, computed, inject, input } from '@angular/core';
import { PlayerService } from 'app/service/players.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-best-elo-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Meilleur ELO final'" [podiumData]="podiumData()"></app-podium>`,
})
export class BestEloPodium {
  public playersService = inject(PlayerService);
  public yearDateRange = inject(YearDateRangeService);

  public year = input.required<number | null>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const range = this.yearDateRange.getRange(this.year(), this.actif());
    const { activeStartDate, endDate } = range;
    const activePlayers = this.playersService.playersActifs(activeStartDate, endDate);

    return _.chain(activePlayers)
      .map(player => ({
        player,
        lastElo: _.chain(this.playersService.playersElo())
          .filter(change =>
            change.player === player &&
            this.yearDateRange.includesDate(change.match.date, range)
          )
          .sortBy(change => change.match.date)
          .last()
          .value(),
      }))
      .filter(data => !_.isNil(data.lastElo))
      .map(data => ({ player: data.player, elo: data.lastElo?.elo }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });
}
