import { inject, Service, signal, WritableSignal } from "@angular/core";
import { DraftPlayer, DraftSession, Match, PlayerEloChange } from "../model/model";
import _, { String } from "lodash";
import { ConfigService } from "./config.service";
import moment from "moment";

export interface BestEloGap {
    gap: number;
    startDraftId: string | null;
    endDraftId: string | null;
}

const FAKE_MATCH = new Match(0, '', '', 0, 0, new Date(), '');

@Service()
export class PlayerService {

    public config = inject(ConfigService).config;

    public players: WritableSignal<string[]> = signal<[]>([]);
    public playersElo: WritableSignal<PlayerEloChange[]> = signal<[]>([]);

    public addPlayer(player: string) {
        console.log(`Adding player: ${player}`);
        this.players.update(players => _.chain(players).concat(player).uniq().sort().value());
        return player;
    }

    public addPlayerElo(playerElo: PlayerEloChange) {
        this.playersElo.update(playersElo => [...playersElo, playerElo]);
    }

    public updatePlayerElo(player: string, elo: number, match: Match): PlayerEloChange {
        //if date is more recent than the latest elo for the player, add a new PlayerElo entry
        const latestElo = this.getLatestElo(player);
        const playerElo = new PlayerEloChange(player, elo, latestElo?.elo ?? this.config.defaultElo, match);
        if (!latestElo || playerElo.match.date > latestElo.match.date || (playerElo.match.date >= latestElo.match.date && playerElo.match.round > latestElo.match.round)) {
            this.addPlayerElo(playerElo);
        }
        return playerElo;
    }

    public getLatestElo(player: string): PlayerEloChange | null {
        return _.chain(this.playersElo())
            .filter({ player })
            .sortBy(pe => pe.match.date)
            .last()
            .value();
    }

    public getElos(player: string, startDate: moment.Moment, endDate: moment.Moment): PlayerEloChange[] {
        return _.chain(this.playersElo())
            .filter({ player })
            .filter(pe => moment(pe.match.date).isAfter(startDate) && moment(pe.match.date).isBefore(endDate))
            .sortBy(pe => pe.match.date)
            .value();
    }

    public getMaxElo(player: string, startDate: Date, endDate: Date): PlayerEloChange | null {
        return _.chain(this.playersElo())
            .filter({ player })
            .filter(pe => moment(pe.match.date).isBetween(startDate, endDate, null, '[]'))
            .sortBy(pe => pe.elo)
            .last()
            .value();
    }

    public getMinElo(player: string, startDate: Date, endDate: Date): PlayerEloChange | null {
        return _.chain(this.playersElo())
            .filter({ player })
            .filter(pe => moment(pe.match.date).isBetween(startDate, endDate, null, '[]'))
            .sortBy(pe => pe.elo)
            .first()
            .value();
    }

    public getBestEloGap(player: string, startDate?: Date, endDate?: Date): BestEloGap {
        const changes = _.chain(this.playersElo())
            .filter({ player })
            .filter(pe =>
                (!startDate || pe.match.date >= startDate) &&
                (!endDate || pe.match.date <= endDate)
            )
            .orderBy([pe => pe.match.date, pe => pe.match.round], ['asc', 'asc'])
            .value();

        if (changes.length === 0) {
            return { gap: 0, startDraftId: null, endDraftId: null };
        }

        const eloValues = [changes[0].oldElo, ...changes.map(change => change.elo)];
        const draftIds = [changes[0].match.draftId, ...changes.map(change => change.match.draftId)];
        const localMinimumIndexes = [0];

        for (let index = 1; index < eloValues.length - 1; index++) {
            if (eloValues[index] <= eloValues[index - 1] && eloValues[index] < eloValues[index + 1]) {
                localMinimumIndexes.push(index);
            }
        }

        return _.maxBy(
            localMinimumIndexes.map(index => this.getBestGapFrom(eloValues, draftIds, index)),
            result => result.gap
        ) ?? { gap: 0, startDraftId: null, endDraftId: null };
    }

    private getBestGapFrom(eloValues: number[], draftIds: string[], startIndex: number): BestEloGap {
        const startingElo = eloValues[startIndex];

        for (let index = startIndex + 1; index < eloValues.length - 1; index++) {
            if (eloValues[index] >= eloValues[index - 1] && eloValues[index] > eloValues[index + 1]) {
                return {
                    gap: Math.max(0, eloValues[index] - startingElo),
                    startDraftId: draftIds[startIndex],
                    endDraftId: draftIds[index],
                };
            }
        }

        const endIndex = eloValues.length - 1;
        return {
            gap: Math.max(0, eloValues[endIndex] - startingElo),
            startDraftId: draftIds[startIndex],
            endDraftId: draftIds[endIndex],
        };
    }

    public getBestChangeOneMatch(player: string, startDate: Date, endDate: Date): PlayerEloChange {

        return _.chain(this.playersElo())
            .filter({ player })
            .filter(pe => moment(pe.match.date).isBetween(startDate, endDate, null, '[]'))
            .sortBy(pe => pe.elo - pe.oldElo)
            .last()
            .value();
    }

    public getBestChangeOneDraft(player: string, startDate: Date, endDate: Date): number {

        return _.chain(this.playersElo())
            .filter({ player })
            .filter(pe => moment(pe.match.date).isBetween(startDate, endDate, null, '[]'))
            .groupBy(pe => pe.match.draftId)
            .map((group, draftId) => {
                const min = _.minBy(group, pe => pe.oldElo)?.oldElo;
                const max = _.maxBy(group, pe => pe.elo)?.elo;
                return (max ?? 0) - (min ?? 0);
            })
            .compact()
            .sort()
            //  .sortBy(pe => pe.elo - pe.oldElo)
            .last()
            .value();
    }


    public calculateElo(player1: string, player2: string, score1: number, score2: number, date: Date): [number, number] {
        console.log(`Calculating Elo for ${player1} vs ${player2} with scores ${score1}-${score2} on ${date.toISOString()}`);
        const K = this.config.kfactor; // K-factor for Elo calculation
        const player1Elo = this.getLatestElo(player1)?.elo ?? this.config.defaultElo;
        const player2Elo = this.getLatestElo(player2)?.elo ?? this.config.defaultElo;

        // Simplified Elo calculation (replace with actual Elo formula if needed)
        const expectedScore1 = 1 / (1 + Math.pow(10, (player2Elo - player1Elo) / 400));
        const expectedScore2 = 1 / (1 + Math.pow(10, (player1Elo - player2Elo) / 400));

        let matchScore1 = 0.5; // Default to draw
        let matchScore2 = 0.5; // Default to draw
        if (score1 !== score2) {
            matchScore1 = score1 > score2 ? 1 : 0;
            matchScore2 = score2 > score1 ? 1 : 0;

        }

        const newElo1 = Math.round(player1Elo + K * (matchScore1 - expectedScore1));
        const newElo2 = Math.round(player2Elo + K * (matchScore2 - expectedScore2));

        console.log(`New Elo for ${player1}: ${newElo1}, New Elo for ${player2}: ${newElo2}`);

        return [newElo1, newElo2];
    }

    public totalEloChange(player: string, draftSession: DraftSession) {

        const changes = _.chain(draftSession.matches)
            .filter(match => match.player1 === player || match.player2 === player)
            .map(match => match.player1 === player ?
                { eloChange: match.eloChange1, round: match.round } : { eloChange: match.eloChange2, round: match.round })

            .value();

        const before = _.minBy(changes, 'round')?.eloChange?.oldElo ?? 0;
        const after = _.maxBy(changes, 'round')?.eloChange?.elo ?? 0;
        return new PlayerEloChange(player, after, before, FAKE_MATCH);
    }

    public playersActifs(startDate: Date, endDate: Date): string[] {
        return _.chain(this.playersElo())
            .filter(pe => moment(pe.match.date).isBetween(startDate, endDate, null, '[]'))
            .map(pe => pe.player)
            .uniq()
            .sort()
            .value();
    }
}