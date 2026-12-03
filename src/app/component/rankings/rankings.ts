import { DatePipe } from '@angular/common';
import { Component, computed, inject, model } from '@angular/core';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PlayerService } from 'app/service/players.service';
import _ from 'lodash';
import { TreeNode } from 'primeng/api';
import { DividerModule } from 'primeng/divider';
import { PanelModule } from 'primeng/panel';
import { TableModule } from 'primeng/table';
import { TreeTableModule } from 'primeng/treetable';
import { FieldsetModule } from 'primeng/fieldset';
import { EloChange } from "../elo-change/elo-change";
import { DraftService } from 'app/service/drafts.service';
import { Match, PlayerEloChange } from 'app/model/model';
import { PlayerEloChart } from "../chart/player-elo-chart/player-elo-chart";
import { FormsModule } from '@angular/forms';
import { ConfigService } from 'app/service/config.service';
import moment from 'moment';
import { RouterLink } from "@angular/router";

@Component({
  imports: [PanelModule, TableModule, DividerModule, DatePipe, TreeTableModule, FieldsetModule, EloChange, PlayerEloChart, ToggleSwitchModule, FormsModule, RouterLink],
  selector: 'app-rankings',
  styleUrl: './rankings.css',
  templateUrl: './rankings.html',
})
export class Rankings {

  public playersService = inject(PlayerService);
  public draftsService = inject(DraftService);
  public config = inject(ConfigService).config;

  public actif = model<boolean>(true);

  public nodes = computed<TreeNode[]>(() => {

    const matches = this.draftsService.matches();

    const cutoffDate = moment().add(-1 * this.config.nbMoisActif, 'months');

    return _.chain(this.playersService.players())
      .map(player => ({ player, lastElo: this.playersService.getLatestElo(player) }))
      .filter(data => !this.actif() || moment(data.lastElo?.match.date).isAfter(cutoffDate))
      .map((data) => {
        const elo = data.lastElo;
        const children = _.chain(this.playersService.playersElo())
          .filter((playerElo) => playerElo.player === data.player)
          .map((playerElo) => ({
            data: { elo: playerElo, date: playerElo.match.date, round: playerElo.match.round, oppData: this.oppData(playerElo, matches) },
          }))
          .orderBy(['data.date', 'data.round'], ['desc', 'desc'])
          .value();
        return {
          data: {
            key: data.player,
            name: data.player,
            eloValue: elo?.elo,
            date: elo?.match.date,

          },
          children: [{ data: { chart: true, player: data.player } }, ...children]
        };
      })
      .orderBy('data.eloValue', 'desc')
      .value();
  });

  public findMatch(matches: Match[], draftId: string, round: number, player: string) {
    return matches.find(match => match.draftId === draftId && match.round === round && (match.player1 === player || match.player2 === player));
  }

  oppData(playerElo: PlayerEloChange, matches: Match[]): any {
    const match = this.findMatch(matches, playerElo.match.draftId, playerElo.match.round, playerElo.player);
    if (!match) return null;
    return match.player1 === playerElo.player ? match.eloChange2 : match.eloChange1;

  }

}
