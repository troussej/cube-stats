import { Component, computed, inject, model, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { Home, Times } from '@primeicons/angular';
import { DraftPlayer } from 'app/model/model';
import { PlayerYearRecap } from 'app/component/year-recap/player-year-recap';
import moment from 'moment';

@Component({
  imports: [PanelModule, FieldsetModule, SelectModule, PlayerEloChart, TableModule, DatePipe, FormsModule, DeckTag, EloChange, SortableColumn, PlayerPicker, ButtonDirective, Home, Times, PlayerYearRecap],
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
  public selectedYear = signal<number | null>(new Date().getFullYear());
  public availableYears = computed(() => {
    const years = _.chain([
      ...this.draftsService.drafts().map(draft => moment(draft.date).year()),
      new Date().getFullYear(),
    ])
      .uniq()
      .sortBy()
      .reverse()
      .value();

    return [
      { label: 'All-time', value: null },
      ...years.map(year => ({ label: String(year), value: year })),
    ];
  });

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe(params => this.names.set(params.get('name')?.split(',') ?? []));
  }

  public draftPlayers = computed(() => {
    const selectedYear = this.selectedYear();
    return _.chain(this.draftsService.drafts())
      .map(draft => ({ players: draft.players, draft }))
      .flatMap(({ players, draft }) => players.map(player => ({ player, draft })))
      .filter((data) =>
        this.names().includes(data.player.name) &&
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

  changePlayer($event?: string[]) {
    console.log('Changing player to', $event);
    if ($event) {
      const selectedPlayers = $event.filter(name => name.trim().length > 0);
      this.names.set(selectedPlayers);
      this.router.navigate(selectedPlayers.length > 0
        ? ['/player', selectedPlayers.join(',')]
        : ['/player']);
    }
  }

  removePlayer(name: string) {
    this.changePlayer(this.names().filter(player => player !== name));
  }

}
