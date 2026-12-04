import { Component, effect, inject, input, model, viewChild } from '@angular/core';
import { ChipModule } from 'primeng/chip';
import { Select, SelectModule } from 'primeng/select';
import { PlayerService } from 'app/service/players.service';
import { FormsModule } from '@angular/forms';
@Component({
  imports: [SelectModule, FormsModule, ChipModule],
  selector: 'app-player-picker',
  styleUrl: './player-picker.css',
  templateUrl: './player-picker.html',
})
export class PlayerPicker {

  names = model<string[]>([]);
  autoOpenWhenEmpty = input(true);
  private select = viewChild<Select>('playerSelect');


  public playersService = inject(PlayerService);

  constructor() {
    effect(() => {
      const names = this.names();
      const select = this.select();

      if (this.autoOpenWhenEmpty() && names.length === 0) {
        select?.show();
      }
    });
  }

  removeItem(event: MouseEvent, name: string) {
    event.stopPropagation();
    this.names.update(names => names.filter(selectedName => selectedName !== name));
  }
}
