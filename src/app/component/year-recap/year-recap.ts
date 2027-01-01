import { DatePipe } from '@angular/common';
import { Component, computed, inject, model } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { YearDateRangeService } from 'app/service/year-date-range.service';
import { FieldsetModule } from 'primeng/fieldset';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { BestEloPodium } from './best-elo-podium';
import { MaxEloPodium } from './max-elo-podium';
import { EloGapPodium } from './elo-gap-podium';
import { BestChangeOneMatchPodium } from './best-change-one-match-podium';
import { BestChangeOneDraftPodium } from './best-change-one-draft-podium';
import { MaxDraftAttendancePodium } from './max-draft-attendance-podium';
import { BestWinratePodium } from './best-winrate-podium';
import { AverageEloPodium } from './average-elo-podium';

import _ from 'lodash';
import moment from 'moment';

@Component({
  imports: [
    DatePipe,
    FieldsetModule,
    ToggleSwitchModule,
    FormsModule,
    SelectModule,
    BestEloPodium,
    MaxEloPodium,
    EloGapPodium,
    BestChangeOneMatchPodium,
    BestChangeOneDraftPodium,
    MaxDraftAttendancePodium,
    BestWinratePodium,
    AverageEloPodium,
  ],
  selector: 'app-year-recap',
  styleUrl: './year-recap.css',
  templateUrl: './year-recap.html',
})
export class YearRecap {

  public draftsService = inject(DraftService);
  public playersService = inject(PlayerService);
  public yearDateRange = inject(YearDateRangeService);
  public config = inject(ConfigService).config;

  public year = model.required<number | null>();
  public actif = model<boolean>(true);

  public availableYears = computed(() => {
    const years = new Set([
      ...this.draftsService.drafts().map(draft => moment(draft.date).year()),
      ...this.draftsService.matches().map(match => moment(match.date).year()),
      new Date().getFullYear(),
    ]);

    return [
      { label: 'Tout les temps', value: null },
      ...[...years]
        .sort((left, right) => right - left)
        .map(year => ({ label: String(year), value: year })),
    ];
  });

  public selectedDateRange = computed(() =>
    this.yearDateRange.getRange(this.year(), this.actif())
  );

  public yearStats = computed<{ playerCount: number; draftCount: number; matchCount: number; gameCount: number; boosterCount: number }>(() => {
    const range = this.selectedDateRange();
    const { startDate, endDate } = range;
    const draftsInYear = _.filter(this.draftsService.drafts(), draft =>
      this.yearDateRange.includesDate(draft.date, range)
    );

    const matchesInYear = _.filter(this.draftsService.matches(), match =>
      this.yearDateRange.includesDate(match.date, range)
    );

    const playersInYear = this.playersService.playersActifs(range.activeStartDate, endDate);

    const boosterCount = _.chain(draftsInYear)
      .map(draft => draft.players.length * 3)
      .sum()
      .value();

    return {
      playerCount: playersInYear.length,
      draftCount: draftsInYear.length,
      matchCount: matchesInYear.length,
      gameCount: matchesInYear.reduce((total, match) => total + match.score1 + match.score2, 0),
      boosterCount
    };
  });

}