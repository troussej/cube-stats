import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ButtonDirective } from 'primeng/button';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { PlayerService } from '../../service/players.service';
import { DraftService } from '../../service/drafts.service';
import { PanelModule } from "primeng/panel";
import { FieldsetModule } from 'primeng/fieldset';
import { PlayerEloChart } from "app/component/chart/player-elo-chart/player-elo-chart";
import { SortableColumn, TableModule } from 'primeng/table';
import _ from 'lodash';
import { DeckTag } from "app/component/deck-tag/deck-tag";
import { EloChange } from "app/component/elo-change/elo-change";
import { Settings } from 'app/component/settings/settings';
import { SettingsService } from 'app/service/settings.service';
import { Home, Times } from '@primeicons/angular';
import { PlayerYearRecap } from 'app/component/year-recap/player-year-recap';
import moment from 'moment';

@Component({
  imports: [PanelModule, FieldsetModule, PlayerEloChart, TableModule, DatePipe, DeckTag, EloChange, SortableColumn, Settings, ButtonDirective, Home, Times, PlayerYearRecap],
  selector: 'app-player-stats',
  styleUrl: './player-stats.css',
  templateUrl: './player-stats.html',
})
export class PlayerStats {
  private route = inject(ActivatedRoute);
  public playerService = inject(PlayerService);
  public draftsService = inject(DraftService);
  public router = inject(Router);
  public selection = inject(SettingsService);

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe(params => {
        const name = params.get('name');
        if (name !== null) {
          this.selection.players.set(name.split(','));
        }
      });
  }

  public draftPlayers = computed(() => {
    const selectedYear = this.selection.year();
    return _.chain(this.draftsService.drafts())
      .map(draft => ({ players: draft.players, draft }))
      .flatMap(({ players, draft }) => players.map(player => ({ player, draft })))
      .filter((data) =>
        this.selection.players().includes(data.player.name) &&
        (selectedYear === null || moment(data.draft.date).year() === selectedYear)
      )
      .map(data => ({
        player: data.player,
        draftId: data.draft.id,
        date: data.draft.date,
        deck: data.player.deck,
        deckImg: data.player.deckImg,
        draft: data.draft,
        score: data.player.score
      }))
      .groupBy('player.name')
      .value()
  });

  changePlayer(players: string[]) {
    this.selection.players.set(players);
    this.router.navigate(players.length > 0
      ? ['/player', players.join(',')]
      : ['/player']);
  }

  removePlayer(name: string) {
    this.changePlayer(this.selection.players().filter(player => player !== name));
  }

}
