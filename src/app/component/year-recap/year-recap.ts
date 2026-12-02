import { Component, computed, inject, input } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { FieldsetModule } from 'primeng/fieldset';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';
import { JsonPipe } from '@angular/common';

@Component({
  imports: [FieldsetModule, Podium, JsonPipe],
  selector: 'app-year-recap',
  styleUrl: './year-recap.css',
  templateUrl: './year-recap.html',
})
export class YearRecap {

  public playersService = inject(PlayerService);
  public draftsService = inject(DraftService);
  public config = inject(ConfigService).config;

  public year = input.required<number>();

  public podiumSize = 3;

  public yearStats = computed<{ playerCount: number; draftCount: number; gameCount: number; boosterCount: number }>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');

    const draftsInYear = _.filter(this.draftsService.drafts(), draft =>
      moment(draft.date).isBetween(startYear, endYear, null, '[]')
    );

    const gamesInYear = _.filter(this.draftsService.games(), game =>
      moment(game.date).isBetween(startYear, endYear, null, '[]')
    );

    const playersInYear = _.chain(gamesInYear)
      .flatMap(game => [game.player1, game.player2])
      .uniq()
      .value();

    const boosterCount = _.chain(draftsInYear)
      .map(draft => draft.players.length * 3)
      .sum()
      .value();

    return {
      playerCount: playersInYear.length,
      draftCount: draftsInYear.length,
      gameCount: gamesInYear.length,
      boosterCount
    };
  });

  public bestEloPodium = computed<PodiumData[]>(() => {

    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())

      .map(player => ({ player, lastElo: this.playersService.getLatestElo(player) }))
      .filter(data => moment(data.lastElo?.game.date).isAfter(startYear))
      .filter(data => moment(data.lastElo?.game.date).isAfter(cutoffDate))
      .map(data => ({ player: data.player, elo: data.lastElo?.elo }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();


  });

  public maxEloPodium = computed<PodiumData[]>(() => {

    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, maxElo: this.playersService.getMaxElo(player, startYear.toDate(), endYear.toDate()) }))
      .filter(data => moment(data.maxElo?.game.date).isAfter(cutoffDate))
      .map(data => ({ player: data.player, elo: data.maxElo?.elo }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();

  });

  public eloGapPodium = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, elo: this.playersService.getEloGap(player, startYear.toDate(), endYear.toDate()) }))
      // .filter(data => moment(data.maxElo?.game.date).isAfter(cutoffDate))
      // .map(data => ({ player: data.player, elo: data.maxElo?.elo }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();

  });

  public bestChangeOneGamePodium = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, bestChange: this.playersService.getBestChangeOneGame(player, cutoffDate.toDate(), endYear.toDate()) }))
      .filter(data => !_.isNil(data.bestChange))
      .map(data => ({ player: data.player, elo: data.bestChange?.elo - data.bestChange?.oldElo }))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });

  public bestChangeOneDraftPodium = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, elo: this.playersService.getBestChangeOneDraft(player, cutoffDate.toDate(), endYear.toDate()) }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });

  public maxDraftAttendancePodium = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');

    const draftsInYear = _.filter(this.draftsService.drafts(), draft =>
      moment(draft.date).isBetween(startYear, endYear, null, '[]')
    );

    return _.chain(draftsInYear)
      .flatMap(draft => draft.players.map(p => p.name))
      .countBy()
      .map((count, player) => ({ player, count }))
      .orderBy(['count'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, count }, index) => new PodiumData(player, index + 1, count))
      .value();
  });

}