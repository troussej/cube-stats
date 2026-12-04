import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeckTag } from 'app/component/deck-tag/deck-tag';
import { DraftSession, Match } from 'app/model/model';
import { extractDeckArchetypes } from 'app/model/deck-archetypes';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import moment from 'moment';
import { DividerModule } from 'primeng/divider';

type MatchResults = { wins: number; losses: number; draws: number };
type GameResults = { games: number; wins: number; losses: number; winRate: number };
type PlayerMatchOutcome = { opponent: string; won: boolean; drawn: boolean };
type OpponentStat = { name: string; matchesPlayed: number; winRate: number };
type DeckColorTotals = { draftsPlayed: number; matchesPlayed: number; wins: number };
type DeckColorStat = { colors: string; draftsPlayed: number; matchesPlayed: number; winRate: number };
type ArchetypeStat = { name: string; draftsPlayed: number; matchesPlayed: number; winRate: number };

@Component({
  imports: [DatePipe, DeckTag, RouterLink, DividerModule],
  selector: 'app-player-year-recap',
  templateUrl: './player-year-recap.html',
})
export class PlayerYearRecap {
  public player = input.required<string>();
  public year = input.required<number | null>();
  public config = inject(ConfigService).config;
  public draftsService = inject(DraftService);
  public playerService = inject(PlayerService);

  public selectedYearStats = computed(() => this.getSelectedYearStats(this.player(), this.year()));

  private getSelectedYearStats(player: string, year: number | null) {
    const drafts = this.draftsService.drafts();
    const matches = this.getPlayerMatches(player, year);
    const results = this.getMatchResults(player, matches);
    const deckColorStats = this.getDeckColorStats(player, year, drafts);
    const archetypeStats = this.getArchetypeStats(player, year, drafts);

    return {
      draftsAttended: this.getDraftsAttended(player, year, drafts),
      matchesPlayed: matches.length,
      ...results,
      winRate: matches.length === 0 ? 0 : Math.round(results.wins / matches.length * 100),
      gameResults: this.getGamesResults(player, matches),
      mostPlayedOpponents: this.getMostPlayedOpponents(player, matches),
      bestDeckColors: deckColorStats.best,
      mostDraftedDeckColors: deckColorStats.mostDrafted,
      bestArchetypes: archetypeStats.archetypes,
      bestThemes: archetypeStats.themes,
      ...this.getEloStats(player, year, drafts),
    };
  }

  private isInSelectedYear(date: Date, year: number | null) {
    return year === null || moment(date).year() === year;
  }

  private getDraftsAttended(player: string, year: number | null, drafts: DraftSession[]) {
    return drafts.filter(draft =>
      this.isInSelectedYear(draft.date, year) &&
      draft.players.some(draftPlayer => draftPlayer.name === player)
    ).length;
  }

  private getPlayerMatches(player: string, year: number | null) {
    return this.draftsService.matches().filter(match =>
      this.isInSelectedYear(match.date, year) &&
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

  private getGamesResults(player: string, matches: Match[]): GameResults {
    const results = matches.reduce((totals, match) => {
      const playerIsFirst = match.player1 === player;
      const wins = playerIsFirst ? match.score1 : match.score2;
      const losses = playerIsFirst ? match.score2 : match.score1;

      totals.wins += wins;
      totals.losses += losses;
      totals.games += wins + losses;
      return totals;
    }, { games: 0, wins: 0, losses: 0 });

    return {
      ...results,
      winRate: results.games === 0 ? 0 : Math.round(results.wins / results.games * 100),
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
    year: number | null,
    drafts: DraftSession[],
  ): { best: DeckColorStat[]; mostDrafted: DeckColorStat[] } {
    const colorResults = new Map<string, DeckColorTotals>();
    const colorOrder = 'WUBRG';

    for (const draft of drafts) {
      if (!this.isInSelectedYear(draft.date, year)) {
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

  private getArchetypeStats(player: string, year: number | null, drafts: DraftSession[]) {
    const archetypes = new Map<string, DeckColorTotals>();
    const themes = new Map<string, DeckColorTotals>();

    for (const draft of drafts) {
      if (!this.isInSelectedYear(draft.date, year)) {
        continue;
      }

      const draftPlayer = draft.players.find(draftPlayer => draftPlayer.name === player);
      if (!draftPlayer) {
        continue;
      }

      const matchesPlayed = draftPlayer.wins + draftPlayer.losses + draftPlayer.draws;
      if (matchesPlayed === 0) {
        continue;
      }

      const tags = extractDeckArchetypes(draftPlayer.deck, this.config);
      for (const [totals, names] of [[archetypes, tags.archetypes], [themes, tags.themes]] as const) {
        for (const name of new Set(names)) {
          const result = totals.get(name) ?? { draftsPlayed: 0, matchesPlayed: 0, wins: 0 };
          result.draftsPlayed++;
          result.matchesPlayed += matchesPlayed;
          result.wins += draftPlayer.wins;
          totals.set(name, result);
        }
      }
    }

    const topThree = (totals: Map<string, DeckColorTotals>): ArchetypeStat[] =>
      [...totals.entries()]
        .sort(([leftName, left], [rightName, right]) =>
          right.wins / right.matchesPlayed - left.wins / left.matchesPlayed ||
          right.matchesPlayed - left.matchesPlayed ||
          leftName.localeCompare(rightName)
        )
        .slice(0, 3)
        .map(([name, stats]) => ({
          name,
          draftsPlayed: stats.draftsPlayed,
          matchesPlayed: stats.matchesPlayed,
          winRate: Math.round(stats.wins / stats.matchesPlayed * 100),
        }));

    return { archetypes: topThree(archetypes), themes: topThree(themes) };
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

  private getEloStats(player: string, year: number | null, drafts: DraftSession[]) {
    const startDate = year === null ? undefined : moment().year(year).startOf('year').toDate();
    const endDate = year === null ? undefined : moment().year(year).endOf('year').toDate();
    const bestEloGap = this.playerService.getBestEloGap(player, startDate, endDate);
    const bestEloGapStartDate = drafts.find(draft => draft.id === bestEloGap.startDraftId)?.date ?? null;
    const bestEloGapEndDate = drafts.find(draft => draft.id === bestEloGap.endDraftId)?.date ?? null;
    const eloChanges = this.playerService.playersElo()
      .filter(change =>
        change.player === player &&
        this.isInSelectedYear(change.match.date, year)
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
