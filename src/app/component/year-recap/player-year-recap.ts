import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import moment from 'moment';

@Component({
  imports: [DatePipe],
  selector: 'app-player-year-recap',
  templateUrl: './player-year-recap.html',
})
export class PlayerYearRecap {
  public player = input.required<string>();
  public draftsService = inject(DraftService);
  public playerService = inject(PlayerService);
  public currentYear = new Date().getFullYear();

  public currentYearStats = computed(() => {
    const player = this.player();
    const startYear = moment().year(this.currentYear).startOf('year');
    const endYear = moment().year(this.currentYear).endOf('year');

    const drafts = this.draftsService.drafts();
    const draftsAttended = drafts.filter(draft =>
      moment(draft.date).isBetween(startYear, endYear, null, '[]') &&
      draft.players.some(draftPlayer => draftPlayer.name === player)
    ).length;

    const bestEloGap = this.playerService.getBestEloGap(player, startYear.toDate(), endYear.toDate());
    const bestEloGapStartDate = drafts.find(draft => draft.id === bestEloGap.startDraftId)?.date ?? null;
    const bestEloGapEndDate = drafts.find(draft => draft.id === bestEloGap.endDraftId)?.date ?? null;

    const games = this.draftsService.games().filter(game =>
      moment(game.date).isBetween(startYear, endYear, null, '[]') &&
      (game.player1 === player || game.player2 === player)
    );

    const eloChanges = this.playerService.playersElo()
      .filter(change =>
        change.player === player &&
        moment(change.game.date).isBetween(startYear, endYear, null, '[]')
      )
      .sort((left, right) =>
        moment(left.game.date).valueOf() - moment(right.game.date).valueOf() ||
        left.game.round - right.game.round
      );

    const results = games.reduce((totals, game) => {
      if (game.score1 === game.score2) {
        totals.draws++;
      } else if (
        (game.player1 === player && game.score1 > game.score2) ||
        (game.player2 === player && game.score2 > game.score1)
      ) {
        totals.wins++;
      } else {
        totals.losses++;
      }

      return totals;
    }, { wins: 0, losses: 0, draws: 0 });

    return {
      draftsAttended,
      gamesPlayed: games.length,
      ...results,
      winRate: games.length === 0 ? 0 : Math.round(results.wins / games.length * 100),
      bestEloGap,
      bestEloGapStartDate,
      bestEloGapEndDate,
      peakElo: eloChanges.length > 0
        ? Math.max(...eloChanges.map(change => change.elo))
        : null,
    };
  });
}
