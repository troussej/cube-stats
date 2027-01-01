import { TestBed } from '@angular/core/testing';
import { Match, PlayerEloChange } from 'app/model/model';
import { ConfigService } from './config.service';
import { PlayerService } from './players.service';
import moment from 'moment';

describe('PlayerService', () => {
    let service: PlayerService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [ConfigService, PlayerService],
        });

        service = TestBed.inject(PlayerService);
    });

    it('uses the first local maximum after each local Elo minimum', () => {
        const startDate = new Date(2026, 0, 1);
        const endDate = new Date(2026, 11, 31);
        const firstMatch = new Match(1, 'Alice', 'Bob', 0, 2, new Date(2026, 1, 1), 'draft-1');
        const peakMatch = new Match(2, 'Alice', 'Bob', 2, 0, new Date(2026, 2, 1), 'draft-2');
        const lowerMatch = new Match(3, 'Alice', 'Bob', 0, 2, new Date(2026, 3, 1), 'draft-3');
        const nextPeakMatch = new Match(4, 'Alice', 'Bob', 2, 0, new Date(2026, 4, 1), 'draft-4');
        const finalMatch = new Match(5, 'Alice', 'Bob', 0, 2, new Date(2026, 5, 1), 'draft-5');

        service.playersElo.set([
            new PlayerEloChange('Alice', 1400, 1500, firstMatch),
            new PlayerEloChange('Alice', 1600, 1400, peakMatch),
            new PlayerEloChange('Alice', 1500, 1600, lowerMatch),
            new PlayerEloChange('Alice', 1700, 1500, nextPeakMatch),
            new PlayerEloChange('Alice', 1600, 1700, finalMatch),
        ]);

        expect(service.getBestEloGap('Alice', startDate, endDate)).toEqual({
            gap: 200,
            startDraftId: 'draft-1',
            endDraftId: 'draft-2',
        });
    });

    it('includes Elo changes on the range boundaries', () => {
        const boundaryDate = new Date(2026, 0, 1);
        const match = new Match(1, 'Alice', 'Bob', 2, 1, boundaryDate, 'draft-1');
        service.playersElo.set([new PlayerEloChange('Alice', 1400, 1200, match)]);

        expect(service.getElos('Alice', moment(boundaryDate), moment(boundaryDate))).toHaveLength(1);
    });
});
