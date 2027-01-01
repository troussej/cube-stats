import { Component, computed, inject, input } from '@angular/core';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';

@Component({
  selector: 'app-best-winrate-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Winrate (% Matches)'" [podiumData]="podiumData()"></app-podium>`,
})
export class BestWinratePodium {
  public draftsService = inject(DraftService);
  public playersService = inject(PlayerService);
  public yearDateRange = inject(YearDateRangeService);

  public year = input.required<number | null>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const range = this.yearDateRange.getRange(this.year(), this.actif());
    const { activeStartDate, endDate } = range;
    const activePlayers = new Set(this.playersService.playersActifs(activeStartDate, endDate));

    return _.chain(this.draftsService.matches())
      .filter(match => this.yearDateRange.includesDate(match.date, range))
      .flatMap(match => [
        { player: match.player1, won: match.score1 > match.score2 },
        { player: match.player2, won: match.score2 > match.score1 },
      ])
      .filter(result => activePlayers.has(result.player))
      .groupBy('player')
      .map((results, player) => ({
        player,
        matchesPlayed: results.length,
        winRate: Math.round(_.filter(results, result => result.won).length / results.length * 100),
      }))
      .orderBy(['winRate', 'matchesPlayed'], ['desc', 'desc'])
      .map(({ player, winRate }, index) => new PodiumData(player, index + 1, winRate))
      .value();
  });
}
