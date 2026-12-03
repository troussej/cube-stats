import { Component, computed, inject, input } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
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
  public config = inject(ConfigService).config;

  public year = input.required<number>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = this.actif()
      ? moment().add(-1 * this.config.nbMoisActif, 'months')
      : startYear;

    const activePlayers = new Set(this.playersService.playersActifs(cutoffDate.toDate(), endYear.toDate()));

    return _.chain(this.draftsService.matches())
      .filter(match => moment(match.date).isBetween(startYear, endYear, null, '[]'))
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
