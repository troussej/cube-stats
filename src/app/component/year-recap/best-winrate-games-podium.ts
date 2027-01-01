import { Component, computed, inject, input } from '@angular/core';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-best-winrate-games-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Winrate (% Games)'" [podiumData]="podiumData()"></app-podium>`,
})
export class BestWinrateGamesPodium {
  public draftsService = inject(DraftService);
  public playersService = inject(PlayerService);
  public yearDateRange = inject(YearDateRangeService);

  public year = input.required<number>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const { startDate, endDate } = this.yearDateRange.getRange(this.year(), this.actif());
    const activePlayers = new Set(this.playersService.playersActifs(startDate, endDate));

    return _.chain(this.draftsService.matches())
      .filter(match => moment(match.date).isBetween(startDate, endDate, null, '[]'))
      .flatMap(match => {
        const gamesPlayed = match.score1 + match.score2;
        return [
          { player: match.player1, gamesWon: match.score1, gamesPlayed },
          { player: match.player2, gamesWon: match.score2, gamesPlayed },
        ];
      })
      .filter(result => activePlayers.has(result.player) && result.gamesPlayed > 0)
      .groupBy('player')
      .map((results, player) => {
        const gamesPlayed = _.sumBy(results, 'gamesPlayed');
        const gamesWon = _.sumBy(results, 'gamesWon');
        return {
          player,
          gamesPlayed,
          winRate: Math.round(gamesWon / gamesPlayed * 100),
        };
      })
      .orderBy(['winRate', 'gamesPlayed'], ['desc', 'desc'])
      .map(({ player, winRate }, index) => new PodiumData(player, index + 1, winRate))
      .value();
  });
}
