import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeckTag } from 'app/component/deck-tag/deck-tag';
import { DraftSession, Match } from 'app/model/model';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import moment from 'moment';
import { DividerModule } from 'primeng/divider';

type MatchResults = { wins: number; losses: number; draws: number };
type PartyResults = MatchResults & { parties: number; winRate: number };
type PlayerMatchOutcome = { opponent: string; won: boolean; drawn: boolean };
type OpponentStat = { name: string; matchesPlayed: number; winRate: number };
type DeckColorTotals = { draftsPlayed: number; matchesPlayed: number; wins: number };
type DeckColorStat = { colors: string; draftsPlayed: number; matchesPlayed: number; winRate: number };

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
    const matches = this.getPlayerMatches(player, startDate, endDate);
    const results = this.getMatchResults(player, matches);
    const deckColorStats = this.getDeckColorStats(player, startDate, endDate, drafts);

    return {
      draftsAttended: this.getDraftsAttended(player, startDate, endDate, drafts),
      matchesPlayed: matches.length,
      ...results,
      winRate: matches.length === 0 ? 0 : Math.round(results.wins / matches.length * 100),
      partyResults: this.getSubGamesResults(player, matches),
      mostPlayedOpponents: this.getMostPlayedOpponents(player, matches),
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

  private getPlayerMatches(player: string, startDate: Date, endDate: Date) {
    return this.draftsService.matches().filter(match =>
      moment(match.date).isBetween(startDate, endDate, null, '[]') &&
      (match.player1 === player || match.player2 === player)
    );
  }

  private getMatchResults(player: string, matches: Match[]): MatchResults {
    return matches.reduce((totals, match) => {
      const outcome = this.getPlayerMatchOutcome(player, match);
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

  private getSubGamesResults(player: string, matches: Match[]): PartyResults {
    const results = matches.reduce((totals, match) => {
      const playerIsFirst = match.player1 === player;
      const wins = playerIsFirst ? match.score1 : match.score2;
      const losses = playerIsFirst ? match.score2 : match.score1;

      totals.wins += wins;
      totals.losses += losses;
      totals.draws += GAMES_PER_MATCH - wins - losses;
      return totals;
    }, { wins: 0, losses: 0, draws: 0 });
    const parties = matches.length * GAMES_PER_MATCH;

    return {
      ...results,
      parties,
      winRate: parties === 0 ? 0 : Math.round(results.wins / parties * 100),
    };
  }

  private getMostPlayedOpponents(player: string, matches: Match[]): OpponentStat[] {
    const opponentResults = new Map<string, { matchesPlayed: number; wins: number }>();
    for (const match of matches) {
      const outcome = this.getPlayerMatchOutcome(player, match);
      const opponentResult = opponentResults.get(outcome.opponent) ?? { matchesPlayed: 0, wins: 0 };

      opponentResult.matchesPlayed++;
      if (outcome.won) {
        opponentResult.wins++;
      }
      opponentResults.set(outcome.opponent, opponentResult);
    }

    return [...opponentResults.entries()]
      .sort(([leftName, leftStats], [rightName, rightStats]) =>
        rightStats.matchesPlayed - leftStats.matchesPlayed || leftName.localeCompare(rightName)
      )
      .slice(0, 3)
      .map(([name, stats]) => ({
        name,
        matchesPlayed: stats.matchesPlayed,
        winRate: Math.round(stats.wins / stats.matchesPlayed * 100),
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
      const matchesPlayed = draftPlayer.wins + draftPlayer.losses + draftPlayer.draws;
      if (!mainColors || matchesPlayed === 0) {
        continue;
      }

      const colors = [...new Set(mainColors.toUpperCase())]
        .sort((left, right) => colorOrder.indexOf(left) - colorOrder.indexOf(right))
        .join('');
      const result = colorResults.get(colors) ?? { draftsPlayed: 0, matchesPlayed: 0, wins: 0 };
      result.draftsPlayed++;
      result.matchesPlayed += matchesPlayed;
      result.wins += draftPlayer.wins;
      colorResults.set(colors, result);
    }

    const combos = [...colorResults.entries()];
    const toDeckColorStat = ([colors, stats]: [string, DeckColorTotals]): DeckColorStat => ({
      colors,
      draftsPlayed: stats.draftsPlayed,
      matchesPlayed: stats.matchesPlayed,
      winRate: Math.round(stats.wins / stats.matchesPlayed * 100),
    });

    return {
      best: [...combos]
        .sort(([leftColors, leftStats], [rightColors, rightStats]) =>
          rightStats.wins / rightStats.matchesPlayed - leftStats.wins / leftStats.matchesPlayed ||
          rightStats.matchesPlayed - leftStats.matchesPlayed ||
          leftColors.localeCompare(rightColors)
        )
        .slice(0, 3)
        .map(toDeckColorStat),
      mostDrafted: [...combos]
        .sort(([leftColors, leftStats], [rightColors, rightStats]) =>
          rightStats.draftsPlayed - leftStats.draftsPlayed ||
          rightStats.matchesPlayed - leftStats.matchesPlayed ||
          rightStats.wins / rightStats.matchesPlayed - leftStats.wins / leftStats.matchesPlayed ||
          leftColors.localeCompare(rightColors)
        )
        .slice(0, 3)
        .map(toDeckColorStat),
    };
  }

  private getPlayerMatchOutcome(player: string, match: Match): PlayerMatchOutcome {
    const playerIsFirst = match.player1 === player;
    const playerScore = playerIsFirst ? match.score1 : match.score2;
    const opponentScore = playerIsFirst ? match.score2 : match.score1;

    return {
      opponent: playerIsFirst ? match.player2 : match.player1,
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
        moment(change.match.date).isBetween(startDate, endDate, null, '[]')
      )
      .sort((left, right) =>
        moment(left.match.date).valueOf() - moment(right.match.date).valueOf() ||
        left.match.round - right.match.round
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
