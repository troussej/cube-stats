import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeckTag } from 'app/component/deck-tag/deck-tag';
import { DraftSession, Game } from 'app/model/model';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import moment from 'moment';
import { DividerModule } from 'primeng/divider';

type GameResults = { wins: number; losses: number; draws: number };
type PartyResults = GameResults & { parties: number; winRate: number };
type PlayerGameOutcome = { opponent: string; won: boolean; drawn: boolean };
type OpponentStat = { name: string; gamesPlayed: number; winRate: number };
type DeckColorTotals = { draftsPlayed: number; gamesPlayed: number; wins: number };
type DeckColorStat = { colors: string; draftsPlayed: number; gamesPlayed: number; winRate: number };

const GAMES_PER_MATCH = 3;

@Component({
  imports: [DatePipe, DeckTag, RouterLink, DividerModule],
  selector: 'app-player-year-recap',
  templateUrl: './player-year-recap.html',
})
export class PlayerYearRecap {
  public player = input.required<string>();
  public year = input.required<number>();
  public config = inject(ConfigService).config;
  public draftsService = inject(DraftService);
  public playerService = inject(PlayerService);

  public selectedYearStats = computed(() => this.getSelectedYearStats(this.player(), this.year()));

  private getSelectedYearStats(player: string, year: number) {
    const startDate = moment().year(year).startOf('year').toDate();
    const endDate = moment().year(year).endOf('year').toDate();
    const drafts = this.draftsService.drafts();
    const games = this.getPlayerGames(player, startDate, endDate);
    const results = this.getGameResults(player, games);
    const deckColorStats = this.getDeckColorStats(player, startDate, endDate, drafts);

    return {
      draftsAttended: this.getDraftsAttended(player, startDate, endDate, drafts),
      gamesPlayed: games.length,
      ...results,
      winRate: games.length === 0 ? 0 : Math.round(results.wins / games.length * 100),
      partyResults: this.getSubGamesResults(player, games),
      mostPlayedOpponents: this.getMostPlayedOpponents(player, games),
      bestDeckColors: deckColorStats.best,
      mostDraftedDeckColors: deckColorStats.mostDrafted,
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

  private getSubGamesResults(player: string, games: Game[]): PartyResults {
    const results = games.reduce((totals, game) => {
      const playerIsFirst = game.player1 === player;
      const wins = playerIsFirst ? game.score1 : game.score2;
      const losses = playerIsFirst ? game.score2 : game.score1;

      totals.wins += wins;
      totals.losses += losses;
      totals.draws += GAMES_PER_MATCH - wins - losses;
      return totals;
    }, { wins: 0, losses: 0, draws: 0 });
    const parties = games.length * GAMES_PER_MATCH;

    return {
      ...results,
      parties,
      winRate: parties === 0 ? 0 : Math.round(results.wins / parties * 100),
    };
  }

  private getMostPlayedOpponents(player: string, games: Game[]): OpponentStat[] {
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

    return [...opponentResults.entries()]
      .sort(([leftName, leftStats], [rightName, rightStats]) =>
        rightStats.gamesPlayed - leftStats.gamesPlayed || leftName.localeCompare(rightName)
      )
      .slice(0, 3)
      .map(([name, stats]) => ({
        name,
        gamesPlayed: stats.gamesPlayed,
        winRate: Math.round(stats.wins / stats.gamesPlayed * 100),
      }));
  }

  private getDeckColorStats(
    player: string,
    startDate: Date,
    endDate: Date,
    drafts: DraftSession[],
  ): { best: DeckColorStat[]; mostDrafted: DeckColorStat[] } {
    const colorResults = new Map<string, DeckColorTotals>();
    const colorOrder = 'WUBRG';

    for (const draft of drafts) {
      if (!moment(draft.date).isBetween(startDate, endDate, null, '[]')) {
        continue;
      }

      const draftPlayer = draft.players.find(draftPlayer => draftPlayer.name === player);
      if (!draftPlayer) {
        continue;
      }

      const mainColors = this.config.deckNameRegex.exec(draftPlayer.deck)?.[1];
      const gamesPlayed = draftPlayer.wins + draftPlayer.losses + draftPlayer.draws;
      if (!mainColors || gamesPlayed === 0) {
        continue;
      }

      const colors = [...new Set(mainColors.toUpperCase())]
        .sort((left, right) => colorOrder.indexOf(left) - colorOrder.indexOf(right))
        .join('');
      const result = colorResults.get(colors) ?? { draftsPlayed: 0, gamesPlayed: 0, wins: 0 };
      result.draftsPlayed++;
      result.gamesPlayed += gamesPlayed;
      result.wins += draftPlayer.wins;
      colorResults.set(colors, result);
    }

    const combos = [...colorResults.entries()];
    const toDeckColorStat = ([colors, stats]: [string, DeckColorTotals]): DeckColorStat => ({
      colors,
      draftsPlayed: stats.draftsPlayed,
      gamesPlayed: stats.gamesPlayed,
      winRate: Math.round(stats.wins / stats.gamesPlayed * 100),
    });

    return {
      best: [...combos]
        .sort(([leftColors, leftStats], [rightColors, rightStats]) =>
          rightStats.wins / rightStats.gamesPlayed - leftStats.wins / leftStats.gamesPlayed ||
          rightStats.gamesPlayed - leftStats.gamesPlayed ||
          leftColors.localeCompare(rightColors)
        )
        .slice(0, 3)
        .map(toDeckColorStat),
      mostDrafted: [...combos]
        .sort(([leftColors, leftStats], [rightColors, rightStats]) =>
          rightStats.draftsPlayed - leftStats.draftsPlayed ||
          rightStats.gamesPlayed - leftStats.gamesPlayed ||
          rightStats.wins / rightStats.gamesPlayed - leftStats.wins / leftStats.gamesPlayed ||
          leftColors.localeCompare(rightColors)
        )
        .slice(0, 3)
        .map(toDeckColorStat),
    };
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
