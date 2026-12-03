import { TestBed } from '@angular/core/testing';
import { Game, PlayerEloChange } from 'app/model/model';
import { ConfigService } from './config.service';
import { PlayerService } from './players.service';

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
        const firstGame = new Game(1, 'Alice', 'Bob', 0, 2, new Date(2026, 1, 1), 'draft-1');
        const peakGame = new Game(2, 'Alice', 'Bob', 2, 0, new Date(2026, 2, 1), 'draft-2');
        const lowerGame = new Game(3, 'Alice', 'Bob', 0, 2, new Date(2026, 3, 1), 'draft-3');
        const nextPeakGame = new Game(4, 'Alice', 'Bob', 2, 0, new Date(2026, 4, 1), 'draft-4');
        const finalGame = new Game(5, 'Alice', 'Bob', 0, 2, new Date(2026, 5, 1), 'draft-5');

        service.playersElo.set([
            new PlayerEloChange('Alice', 1400, 1500, firstGame),
            new PlayerEloChange('Alice', 1600, 1400, peakGame),
            new PlayerEloChange('Alice', 1500, 1600, lowerGame),
            new PlayerEloChange('Alice', 1700, 1500, nextPeakGame),
            new PlayerEloChange('Alice', 1600, 1700, finalGame),
        ]);

        expect(service.getBestEloGap('Alice', startDate, endDate)).toEqual({
            gap: 200,
            startDraftId: 'draft-1',
            endDraftId: 'draft-2',
        });
    });
});
