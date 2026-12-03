import { Component, computed, inject, model, signal } from '@angular/core';
import { ButtonDirective } from 'primeng/button';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { PlayerService } from '../../service/players.service';
import { DraftService } from '../../service/drafts.service';
import { Panel, PanelModule } from "primeng/panel";
import { FieldsetModule } from 'primeng/fieldset';
import { SelectModule } from 'primeng/select';
import { PlayerEloChart } from "app/component/chart/player-elo-chart/player-elo-chart";
import { SortableColumn, TableModule } from 'primeng/table';
import _ from 'lodash';
import { DeckTag } from "app/component/deck-tag/deck-tag";
import { EloChange } from "app/component/elo-change/elo-change";
import { PlayerPicker } from "app/component/player-picker/player-picker";
import { Home } from '@primeicons/angular';
import { DraftPlayer } from 'app/model/model';
import { PlayerYearRecap } from 'app/component/year-recap/player-year-recap';
import moment from 'moment';

@Component({
  imports: [PanelModule, FieldsetModule, SelectModule, PlayerEloChart, TableModule, DatePipe, FormsModule, DeckTag, EloChange, SortableColumn, PlayerPicker, ButtonDirective, Home, PlayerYearRecap],
  selector: 'app-player-stats',
  styleUrl: './player-stats.css',
  templateUrl: './player-stats.html',
})
export class PlayerStats {


  public names = model<string[]>([]);

  private route = inject(ActivatedRoute);
  public playerService = inject(PlayerService);
  public draftsService = inject(DraftService);
  public router = inject(Router);
  public selectedYear = signal(new Date().getFullYear());
  public availableYears = computed(() => _.chain([
    ...this.draftsService.drafts().map(draft => moment(draft.date).year()),
    ...this.draftsService.games().map(game => moment(game.date).year()),
    new Date().getFullYear(),
  ])
    .uniq()
    .sortBy()
    .reverse()
    .value());

  constructor() {
    this.names.set(!_.isNil(this.route.snapshot.paramMap.get('name')) ? this.route.snapshot.paramMap.get('name')?.split(',')! : []);
  }

  public draftPlayers = computed(() => {
    return _.chain(this.draftsService.drafts())
      .map(draft => ({ players: draft.players, draft }))
      .flatMap(({ players, draft }) => players.map(player => ({ player, draft })))
      .filter((data) =>
        this.names().includes(data.player.name) &&
        moment(data.draft.date).year() === this.selectedYear()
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

  changePlayer($event?: string[]) {
    console.log('Changing player to', $event);
    if ($event) {
      this.names.set($event);
      this.router.navigate(['/player', $event.join(',')]);
    }
  }

}
