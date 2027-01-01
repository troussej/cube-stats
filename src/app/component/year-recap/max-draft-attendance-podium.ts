import { Component, computed, inject, input } from '@angular/core';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { ConfigService } from 'app/service/config.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
import { Podium, PodiumData } from '../chart/podium/podium';
import _ from 'lodash';

@Component({
  selector: 'app-max-draft-attendance-podium',
  imports: [Podium],
  template: `<app-podium [title]="'Participations'" [podiumData]="podiumData()" [podiumSize]="config.podiumSize"></app-podium>`,
})
export class MaxDraftAttendancePodium {
  public draftsService = inject(DraftService);
  public playersService = inject(PlayerService);
  public yearDateRange = inject(YearDateRangeService);
  public config = inject(ConfigService).config;

  public year = input.required<number | null>();
  public actif = input(true);

  public podiumData = computed<PodiumData[]>(() => {
    const range = this.yearDateRange.getRange(this.year(), this.actif());
    const { activeStartDate, endDate } = range;
    const draftsInYear = _.filter(this.draftsService.drafts(), draft =>
      this.yearDateRange.includesDate(draft.date, range)
    );

    const activePlayers = new Set(this.playersService.playersActifs(activeStartDate, endDate));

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
