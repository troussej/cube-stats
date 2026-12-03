import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DraftPlayer, DraftSession, Game, PlayerEloChange } from 'app/model/model';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { PlayerYearRecap } from './player-year-recap';

describe('PlayerYearRecap', () => {
  let fixture: ComponentFixture<PlayerYearRecap>;

  beforeEach(async () => {
    const currentYear = new Date().getFullYear();
    const firstEloGame = new Game(1, 'Alice', 'Bob', 2, 1, new Date(currentYear, 1, 1), 'current');
    const lastEloGame = new Game(2, 'Alice', 'Bob', 2, 1, new Date(currentYear, 8, 1), 'current');
    const previousEloGame = new Game(3, 'Alice', 'Bob', 2, 1, new Date(currentYear - 1, 8, 1), 'previous');

    await TestBed.configureTestingModule({
      imports: [PlayerYearRecap],
      providers: [
        {
          provide: DraftService,
          useValue: {
            drafts: signal([
              new DraftSession('current', new Date(currentYear, 2, 1), [new DraftPlayer('Alice', 'Deck')]),
              new DraftSession('other-player', new Date(currentYear, 3, 1), [new DraftPlayer('Bob', 'Deck')]),
              new DraftSession('previous', new Date(currentYear - 1, 2, 1), [new DraftPlayer('Alice', 'Deck')]),
            ]),
            games: signal([
              new Game(1, 'Alice', 'Bob', 2, 1, new Date(currentYear, 2, 1), 'current'),
              new Game(2, 'Bob', 'Alice', 1, 1, new Date(currentYear, 2, 1), 'current'),
              new Game(3, 'Alice', 'Bob', 1, 2, new Date(currentYear, 2, 1), 'current'),
              new Game(4, 'Alice', 'Charlie', 2, 1, new Date(currentYear, 2, 1), 'current'),
              new Game(1, 'Alice', 'Bob', 2, 1, new Date(currentYear - 1, 2, 1), 'previous'),
            ]),
          },
        },
        {
          provide: PlayerService,
          useValue: {
            getBestEloGap: () => ({
              gap: 60,
              startDraftId: 'current',
              endDraftId: 'current',
            }),
            playersElo: signal([
              new PlayerEloChange('Alice', 1560, 1510, lastEloGame),
              new PlayerEloChange('Alice', 1510, 1500, firstEloGame),
              new PlayerEloChange('Alice', 2000, 1950, previousEloGame),
            ]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerYearRecap);
    fixture.componentRef.setInput('player', 'Alice');
    fixture.componentRef.setInput('year', currentYear);
    await fixture.whenStable();
  });

  it('shows current-year attendance, results, and win rate only', () => {
    expect(fixture.componentInstance.selectedYearStats()).toEqual({
      draftsAttended: 1,
      gamesPlayed: 4,
      wins: 2,
      losses: 1,
      draws: 1,
      winRate: 50,
      mostPlayedOpponent: {
        name: 'Bob',
        gamesPlayed: 3,
        winRate: 33,
      },
      bestEloGap: {
        gap: 60,
        startDraftId: 'current',
        endDraftId: 'current',
      },
      bestEloGapStartDate: new Date(new Date().getFullYear(), 2, 1),
      bestEloGapEndDate: new Date(new Date().getFullYear(), 2, 1),
      peakElo: 1560,
    });
  });
});
