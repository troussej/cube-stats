import { Component, computed, inject, input, model } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { FieldsetModule } from 'primeng/fieldset';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { BestEloPodium } from './best-elo-podium';
import { MaxEloPodium } from './max-elo-podium';
import { EloGapPodium } from './elo-gap-podium';
import { BestChangeOneMatchPodium } from './best-change-one-match-podium';
import { BestChangeOneDraftPodium } from './best-change-one-draft-podium';
import { MaxDraftAttendancePodium } from './max-draft-attendance-podium';
import { BestWinratePodium } from './best-winrate-podium';
import { BestWinrateGamesPodium } from './best-winrate-games-podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  imports: [
    FieldsetModule,
    ToggleSwitchModule,
    FormsModule,
    BestEloPodium,
    MaxEloPodium,
    EloGapPodium,
    BestChangeOneMatchPodium,
    BestChangeOneDraftPodium,
    MaxDraftAttendancePodium,
    BestWinratePodium,
    BestWinrateGamesPodium,
  ],
  selector: 'app-year-recap',
  styleUrl: './year-recap.css',
  templateUrl: './year-recap.html',
})
export class YearRecap {

  public draftsService = inject(DraftService);
  public playersService = inject(PlayerService);
  public config = inject(ConfigService).config;

  public year = input.required<number>();
  public actif = model<boolean>(true);

  public yearStats = computed<{ playerCount: number; draftCount: number; matchCount: number; gameCount: number; boosterCount: number }>(() => {
    const startYear = moment().year(this.year()).startOf('year');
    const endYear = moment().year(this.year()).endOf('year');
    const cutoffDate = this.actif()
      ? moment().add(-1 * this.config.nbMoisActif, 'months')
      : startYear;

    const draftsInYear = _.filter(this.draftsService.drafts(), draft =>
      moment(draft.date).isBetween(startYear, endYear, null, '[]')
    );

    const matchesInYear = _.filter(this.draftsService.matches(), match =>
      moment(match.date).isBetween(startYear, endYear, null, '[]')
    );

    const playersInYear = this.playersService.playersActifs(cutoffDate.toDate(), endYear.toDate());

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