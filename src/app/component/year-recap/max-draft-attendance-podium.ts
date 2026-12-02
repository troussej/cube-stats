import { Component, computed, inject, input } from '@angular/core';
import { DraftService } from 'app/service/drafts.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  selector: 'app-max-draft-attendance-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Participations'" [podiumData]="podiumData()"></app-podium>`,
})
export class MaxDraftAttendancePodium {
  public draftsService = inject(DraftService);

  public year = input.required<number>();
  public podiumSize = 3;

  public podiumData = computed<PodiumData[]>(() => {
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
