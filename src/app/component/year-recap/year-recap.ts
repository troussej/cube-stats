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

  public bestEloPodium = computed<PodiumData[]>(() => {

    const startYear = moment().year(this.year()).startOf('year');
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
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, maxElo: this.playersService.getMaxElo(player, startYear.toDate()) }))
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
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, elo: this.playersService.getEloGap(player, startYear.toDate()) }))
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
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, bestChange: this.playersService.getBestChangeOneGame(player, cutoffDate.toDate()) }))
      .filter(data => !_.isNil(data.bestChange))
      .filter(data => moment(data.bestChange?.game.date).isAfter(cutoffDate))
      .map(data => ({ player: data.player, elo: data.bestChange?.elo - data.bestChange?.oldElo }))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });

  public bestChangeOneDraftPodium = computed<PodiumData[]>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, elo: this.playersService.getBestChangeOneDraft(player, startYear.toDate()) }))
      .filter(data => !_.isNil(data.elo))
      .orderBy(['elo'], ['desc'])
      .take(this.podiumSize)
      .map(({ player, elo }, index) => new PodiumData(player, index + 1, elo!))
      .value();
  });

}