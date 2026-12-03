import { Service, WritableSignal, inject, signal } from "@angular/core";
import { DraftPlayer, DraftSession, Match } from "../model/model";
import { PlayerService } from "./players.service";
import _ from "lodash";
import { forkJoin, map, Observable } from "rxjs";
import { SheetService } from "./sheet.service";

@Service()
export class DraftService {

    public playerService = inject(PlayerService);
    public sheetService = inject(SheetService);

    public drafts: WritableSignal<DraftSession[]> = signal<[]>([]);
    public matches: WritableSignal<Match[]> = signal<[]>([]);
    //  public currentDraftSession: WritableSignal<DraftSession | null> = signal<DraftSession | null>(null);


    public init(): Observable<boolean> {

        return forkJoin([
            this.sheetService.getDraftsSessions(),
            this.sheetService.getMatches()

        ]).pipe(
            map(([drafts, matches]) => {
                console.log('Initializing drafts and matches');
                const matchesByDraftId = _.groupBy(matches, 'draftId');
                const draftsById = _.keyBy(drafts, ds => ds.id);

                _.forEach(matchesByDraftId, (matchesForDraft, draftId) => {
                    const draftSession = draftsById[draftId];
                    if (draftSession) {
                        for (const player of draftSession.players) {
                            this.playerService.addPlayer(player.name);
                        }
                        draftSession.matches = matchesForDraft;
                        this.updatePlayerResults(draftSession);


                    }
                });

                _.chain(matches)
                    .orderBy(['date', 'round'], ['asc', 'asc'])
                    .forEach(match => {
                        const [newElo1, newElo2] = this.playerService.calculateElo(match.player1, match.player2, match.score1, match.score2, match.date);

                        const ec1 = this.playerService.updatePlayerElo(match.player1, newElo1, match);
                        const ec2 = this.playerService.updatePlayerElo(match.player2, newElo2, match);
                        match.eloChange1 = ec1;
                        match.eloChange2 = ec2;
                    })
                    .value();


                this.drafts.set(_.values(draftsById));
                this.matches.set(matches);
                console.log('init done', this.drafts(), this.matches());
                return true;
            })
        );
    }

    public updatePlayerResults(draftSession: DraftSession) {
        _.chain(draftSession.players)
            .forEach(player => {
                const result = _.reduce(draftSession.matches, (counts, match) => {
                    if (match.player1 !== player.name && match.player2 !== player.name) {
                        return counts;
                    }

                    if (match.score1 === match.score2) {
                        counts.draws++;
                    } else if ((match.player1 === player.name && match.score1 > match.score2) || (match.player2 === player.name && match.score2 > match.score1)) {
                        counts.wins++;
                    } else {
                        counts.losses++;
                    }

                    return counts;
                }, { wins: 0, losses: 0, draws: 0 });

                player.wins = result.wins;
                player.losses = result.losses;
                player.draws = result.draws;
                player.score = 3 * result.wins + result.draws;
            })
            .value();
    }



}