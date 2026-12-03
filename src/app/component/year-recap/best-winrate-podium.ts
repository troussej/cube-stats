import { Component, computed, inject, input } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-best-winrate-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Winrate (%)'" [podiumData]="podiumData()"></app-podium>`,
})
export class BestWinratePodium {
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

    return _.chain(this.draftsService.games())
      .filter(game => moment(game.date).isBetween(startYear, endYear, null, '[]'))
      .flatMap(game => [
        { player: game.player1, won: game.score1 > game.score2 },
        { player: game.player2, won: game.score2 > game.score1 },
      ])
      .filter(result => activePlayers.has(result.player))
      .groupBy('player')
      .map((results, player) => ({
        player,
        gamesPlayed: results.length,
        winRate: Math.round(_.filter(results, result => result.won).length / results.length * 100),
      }))
      .orderBy(['winRate', 'gamesPlayed'], ['desc', 'desc'])
      .map(({ player, winRate }, index) => new PodiumData(player, index + 1, winRate))
      .value();
  });
}
