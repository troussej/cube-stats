import { Component, computed, inject, input } from '@angular/core';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { ConfigService } from 'app/service/config.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-max-draft-attendance-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Participations'" [podiumData]="podiumData()" [podiumSize]="5"></app-podium>`,
})
export class MaxDraftAttendancePodium {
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

    const draftsInYear = _.filter(this.draftsService.drafts(), draft =>
      moment(draft.date).isBetween(startYear, endYear, null, '[]')
    );

    const activePlayers = new Set(
      _.chain(this.playersService.players())
        .map(player => ({ player, lastElo: this.playersService.getLatestElo(player) }))
        .filter(data => moment(data.lastElo?.game.date).isAfter(cutoffDate))
        .map(data => data.player)
        .value()
    );

    return _.chain(draftsInYear)
      .flatMap(draft => draft.players.map(p => p.name))
      .filter(name => activePlayers.has(name))
      .countBy()
      .map((count, playerName) => ({ playerName, count }))
      .orderBy(['count'], ['desc'])
      .map(({ playerName, count }, index) => new PodiumData(playerName, index + 1, count))
      .value();
  });
}
