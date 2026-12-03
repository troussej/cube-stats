import { Component, inject, model } from '@angular/core';
import { ChipModule } from 'primeng/chip';
import { SelectModule } from 'primeng/select';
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


  public playersService = inject(PlayerService);

  removeItem(event: MouseEvent, name: string) {
    event.stopPropagation();
    this.names.update(names => names.filter(selectedName => selectedName !== name));
  }
}
