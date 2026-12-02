import { Component, computed, inject, input } from '@angular/core';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { FieldsetModule } from 'primeng/fieldset';
import { BestEloPodium } from './best-elo-podium';
import { MaxEloPodium } from './max-elo-podium';
import { EloGapPodium } from './elo-gap-podium';
import { BestChangeOneGamePodium } from './best-change-one-game-podium';
import { BestChangeOneDraftPodium } from './best-change-one-draft-podium';
import { MaxDraftAttendancePodium } from './max-draft-attendance-podium';
import _ from 'lodash';
import moment from 'moment';

@Component({
  imports: [
    FieldsetModule,
    BestEloPodium,
    MaxEloPodium,
    EloGapPodium,
    BestChangeOneGamePodium,
    BestChangeOneDraftPodium,
    MaxDraftAttendancePodium,
  ],
  selector: 'app-year-recap',
  styleUrl: './year-recap.css',
  templateUrl: './year-recap.html',
})
export class YearRecap {

  public draftsService = inject(DraftService);
  public config = inject(ConfigService).config;

  public year = input.required<number>();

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

}