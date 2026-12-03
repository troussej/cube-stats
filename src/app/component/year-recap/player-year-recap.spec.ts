import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DraftPlayer, DraftSession, Match, PlayerEloChange } from 'app/model/model';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { PlayerYearRecap } from './player-year-recap';

describe('PlayerYearRecap', () => {
  let fixture: ComponentFixture<PlayerYearRecap>;

  beforeEach(async () => {
    const currentYear = new Date().getFullYear();
    const firstEloMatch = new Match(1, 'Alice', 'Bob', 2, 1, new Date(currentYear, 1, 1), 'current');
    const lastEloMatch = new Match(2, 'Alice', 'Bob', 2, 1, new Date(currentYear, 8, 1), 'current');
    const previousEloMatch = new Match(3, 'Alice', 'Bob', 2, 1, new Date(currentYear - 1, 8, 1), 'previous');

    await TestBed.configureTestingModule({
      imports: [PlayerYearRecap],
      providers: [
        provideRouter([]),
        {
          provide: DraftService,
          useValue: {
            drafts: signal([
              new DraftSession('current', new Date(currentYear, 2, 1), [
                new DraftPlayer('Alice', 'WU(R)', '', 2, 1, 1),
              ]),
              new DraftSession('alternate', new Date(currentYear, 4, 1), [
                new DraftPlayer('Alice', 'BR(G)', '', 0, 2, 0),
              ]),
              new DraftSession('third-combo', new Date(currentYear, 5, 1), [
                new DraftPlayer('Alice', 'UG(W)', '', 1, 1, 0),
              ]),
              new DraftSession('fourth-combo', new Date(currentYear, 6, 1), [
                new DraftPlayer('Alice', 'RG(U)', '', 0, 1, 0),
              ]),
              new DraftSession('second-wu', new Date(currentYear, 7, 1), [
                new DraftPlayer('Alice', 'WU(G)', '', 0, 2, 0),
              ]),
              new DraftSession('other-player', new Date(currentYear, 3, 1), [new DraftPlayer('Bob', 'Deck')]),
              new DraftSession('previous', new Date(currentYear - 1, 2, 1), [new DraftPlayer('Alice', 'Deck')]),
            ]),
            matches: signal([
              new Match(1, 'Alice', 'Bob', 2, 1, new Date(currentYear, 2, 1), 'current'),
              new Match(2, 'Bob', 'Alice', 1, 1, new Date(currentYear, 2, 1), 'current'),
              new Match(3, 'Alice', 'Bob', 1, 2, new Date(currentYear, 2, 1), 'current'),
              new Match(4, 'Alice', 'Charlie', 2, 1, new Date(currentYear, 2, 1), 'current'),
              new Match(5, 'Alice', 'Dani', 0, 2, new Date(currentYear, 2, 1), 'current'),
              new Match(6, 'Alice', 'Erin', 2, 0, new Date(currentYear, 2, 1), 'current'),
              new Match(1, 'Alice', 'Bob', 2, 1, new Date(currentYear - 1, 2, 1), 'previous'),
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
              new PlayerEloChange('Alice', 1560, 1510, lastEloMatch),
              new PlayerEloChange('Alice', 1510, 1500, firstEloMatch),
              new PlayerEloChange('Alice', 2000, 1950, previousEloMatch),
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

  it('shows current-year attendance, results, and best base deck colors only', () => {
    expect(fixture.componentInstance.selectedYearStats()).toEqual({
      draftsAttended: 5,
      matchesPlayed: 6,
      wins: 3,
      losses: 2,
      draws: 1,
      winRate: 50,
      gameResults: {
        games: 15,
        wins: 8,
        losses: 7,
        winRate: 53,
      },
      mostPlayedOpponents: [
        { name: 'Bob', matchesPlayed: 3, winRate: 33 },
        { name: 'Charlie', matchesPlayed: 1, winRate: 100 },
        { name: 'Dani', matchesPlayed: 1, winRate: 0 },
      ],
      bestDeckColors: [
        { colors: 'UG', draftsPlayed: 1, matchesPlayed: 2, winRate: 50 },
        { colors: 'WU', draftsPlayed: 2, matchesPlayed: 6, winRate: 33 },
        { colors: 'BR', draftsPlayed: 1, matchesPlayed: 2, winRate: 0 },
      ],
      mostDraftedDeckColors: [
        { colors: 'WU', draftsPlayed: 2, matchesPlayed: 6, winRate: 33 },
        { colors: 'UG', draftsPlayed: 1, matchesPlayed: 2, winRate: 50 },
        { colors: 'BR', draftsPlayed: 1, matchesPlayed: 2, winRate: 0 },
      ],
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

  it('includes all years in all-time stats', () => {
    fixture.componentRef.setInput('year', null);

    expect(fixture.componentInstance.selectedYearStats()).toMatchObject({
      draftsAttended: 6,
      matchesPlayed: 7,
      wins: 4,
      losses: 2,
      draws: 1,
      winRate: 57,
      gameResults: {
        games: 18,
        wins: 10,
        losses: 8,
        winRate: 56,
      },
      peakElo: 2000,
    });
  });
});
