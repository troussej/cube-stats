import { Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PlayerPicker } from 'app/component/player-picker/player-picker';
import { DraftService } from 'app/service/drafts.service';
import { SettingsService } from 'app/service/settings.service';
import moment from 'moment';
import { SelectModule } from 'primeng/select';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, PlayerPicker, SelectModule],
  templateUrl: './settings.html',
})
export class Settings {
  readonly selection = inject(SettingsService);
  readonly autoOpenWhenEmpty = input(true);
  readonly playersChange = output<string[]>();
  private readonly draftsService = inject(DraftService);

  readonly availableYears = computed(() => {
    const years = [...new Set([
      ...this.draftsService.drafts().map(draft => moment(draft.date).year()),
      new Date().getFullYear(),
    ])].sort((a, b) => b - a);

    return [
      { label: 'Tout les temps', value: null },
      ...years.map(year => ({ label: String(year), value: year })),
    ];
  });

  changePlayers(players: string[]) {
    const selectedPlayers = players.filter(name => name.trim().length > 0);
    this.selection.players.set(selectedPlayers);
    this.playersChange.emit(selectedPlayers);
  }
}
