import { Component, computed, input } from '@angular/core';
import { DraftSession, Match } from 'app/model/model';
import { DividerModule } from 'primeng/divider';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { PanelModule } from 'primeng/panel';
import { EloChange } from '../elo-change/elo-change';
import { RouterLink } from "@angular/router";


@Component({
  imports: [PanelModule, TableModule, DividerModule, EloChange, RouterLink],
  selector: 'app-round-result',
  styleUrl: './round-result.css',
  templateUrl: './round-result.html',
})
export class RoundResult {

  public draftSession = input.required<DraftSession>();
  public roundNumber = input.required<number>();

  public roundMatches = computed(() => {
    if (!this.draftSession() || !this.roundNumber()) {
      return [];
    }
    return this.draftSession().matches.filter(match => match.round === this.roundNumber());
  });

  public getClasses(p: number, match: Match) {
    if (p == 1) {
      if (match.score1 > match.score2) {
        return 'text-green-300';
      } else if (match.score1 < match.score2) {
        return 'text-red-300'
      }
    }
    if (p == 2) {
      if (match.score1 < match.score2) {
        return 'text-green-300';
      } else if (match.score1 > match.score2) {
        return 'text-red-300'
      }
    }

    return '';
  }

}
