import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { DraftSession, Game } from 'app/model/model';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import moment from 'moment';

type GameResults = { wins: number; losses: number; draws: number };
type PlayerGameOutcome = { opponent: string; won: boolean; drawn: boolean };
type OpponentStats = { name: string; gamesPlayed: number; winRate: number } | null;

@Component({
  imports: [DatePipe],
  selector: 'app-player-year-recap',
  templateUrl: './player-year-recap.html',
})
export class PlayerYearRecap {
  public player = input.required<string>();
  public year = input.required<number>();
  public draftsService = inject(DraftService);
  public playerService = inject(PlayerService);

  public selectedYearStats = computed(() => this.getSelectedYearStats(this.player(), this.year()));

  private getSelectedYearStats(player: string, year: number) {
    const startDate = moment().year(year).startOf('year').toDate();
    const endDate = moment().year(year).endOf('year').toDate();
    const drafts = this.draftsService.drafts();
    const games = this.getPlayerGames(player, startDate, endDate);
    const results = this.getGameResults(player, games);

    return {
      draftsAttended: this.getDraftsAttended(player, startDate, endDate, drafts),
      gamesPlayed: games.length,
      ...results,
      winRate: games.length === 0 ? 0 : Math.round(results.wins / games.length * 100),
      mostPlayedOpponent: this.getMostPlayedOpponent(player, games),
      ...this.getEloStats(player, startDate, endDate, drafts),
    };
  }

  private getDraftsAttended(player: string, startDate: Date, endDate: Date, drafts: DraftSession[]) {
    return drafts.filter(draft =>
      moment(draft.date).isBetween(startDate, endDate, null, '[]') &&
      draft.players.some(draftPlayer => draftPlayer.name === player)
    ).length;
  }

  private getPlayerGames(player: string, startDate: Date, endDate: Date) {
    return this.draftsService.games().filter(game =>
      moment(game.date).isBetween(startDate, endDate, null, '[]') &&
      (game.player1 === player || game.player2 === player)
    );
  }

  private getGameResults(player: string, games: Game[]): GameResults {
    return games.reduce((totals, game) => {
      const outcome = this.getPlayerGameOutcome(player, game);
      if (outcome.drawn) {
        totals.draws++;
      } else if (outcome.won) {
        totals.wins++;
      } else {
        totals.losses++;
      }

      return totals;
    }, { wins: 0, losses: 0, draws: 0 });
  }

  private getMostPlayedOpponent(player: string, games: Game[]): OpponentStats {
    const opponentResults = new Map<string, { gamesPlayed: number; wins: number }>();
    for (const game of games) {
      const outcome = this.getPlayerGameOutcome(player, game);
      const opponentResult = opponentResults.get(outcome.opponent) ?? { gamesPlayed: 0, wins: 0 };

      opponentResult.gamesPlayed++;
      if (outcome.won) {
        opponentResult.wins++;
      }
      opponentResults.set(outcome.opponent, opponentResult);
    }

    const mostPlayedOpponent = [...opponentResults.entries()]
      .sort(([leftName, leftStats], [rightName, rightStats]) =>
        rightStats.gamesPlayed - leftStats.gamesPlayed || leftName.localeCompare(rightName)
      )[0];

    return mostPlayedOpponent
      ? {
        name: mostPlayedOpponent[0],
        gamesPlayed: mostPlayedOpponent[1].gamesPlayed,
        winRate: Math.round(mostPlayedOpponent[1].wins / mostPlayedOpponent[1].gamesPlayed * 100),
      }
      : null;
  }

  private getPlayerGameOutcome(player: string, game: Game): PlayerGameOutcome {
    const playerIsFirst = game.player1 === player;
    const playerScore = playerIsFirst ? game.score1 : game.score2;
    const opponentScore = playerIsFirst ? game.score2 : game.score1;

    return {
      opponent: playerIsFirst ? game.player2 : game.player1,
      won: playerScore > opponentScore,
      drawn: playerScore === opponentScore,
    };
  }

  private getEloStats(player: string, startDate: Date, endDate: Date, drafts: DraftSession[]) {
    const bestEloGap = this.playerService.getBestEloGap(player, startDate, endDate);
    const bestEloGapStartDate = drafts.find(draft => draft.id === bestEloGap.startDraftId)?.date ?? null;
    const bestEloGapEndDate = drafts.find(draft => draft.id === bestEloGap.endDraftId)?.date ?? null;
    const eloChanges = this.playerService.playersElo()
      .filter(change =>
        change.player === player &&
        moment(change.game.date).isBetween(startDate, endDate, null, '[]')
      )
      .sort((left, right) =>
        moment(left.game.date).valueOf() - moment(right.game.date).valueOf() ||
        left.game.round - right.game.round
      );

    return {
      bestEloGap,
      bestEloGapStartDate,
      bestEloGapEndDate,
      peakElo: eloChanges.length > 0
        ? Math.max(...eloChanges.map(change => change.elo))
        : null,
    };
  }
}
