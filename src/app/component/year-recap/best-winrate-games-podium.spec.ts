import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Match } from 'app/model/model';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { BestWinrateGamesPodium } from './best-winrate-games-podium';

describe('BestWinrateGamesPodium', () => {
  let fixture: ComponentFixture<BestWinrateGamesPodium>;

  beforeEach(async () => {
    const year = new Date().getFullYear() - 1;

    await TestBed.configureTestingModule({
      imports: [BestWinrateGamesPodium],
      providers: [
        provideRouter([]),
        ConfigService,
        {
          provide: DraftService,
          useValue: {
            matches: signal<Match[]>([
              new Match(1, 'Alice', 'Bob', 2, 1, new Date(year, 1, 1), 'current'),
              new Match(2, 'Charlie', 'Alice', 0, 3, new Date(year, 1, 2), 'current'),
              new Match(3, 'Alice', 'David', 0, 0, new Date(year, 1, 3), 'current'),
              new Match(1, 'Alice', 'Bob', 0, 3, new Date(year - 1, 1, 1), 'previous'),
            ]),
          },
        },
        {
          provide: PlayerService,
          useValue: {
            playersActifs: () => ['Alice', 'Bob', 'Charlie', 'David'],
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BestWinrateGamesPodium);
    fixture.componentRef.setInput('year', year);
    fixture.componentRef.setInput('actif', false);
    await fixture.whenStable();
  });

  it('ranks active players by game winrate using scores from the selected year', () => {
    expect(fixture.componentInstance.podiumData().map(({ player, rank, value }) => ({ player, rank, value })))
      .toEqual([
        { player: 'Alice', rank: 1, value: 83 },
        { player: 'Bob', rank: 2, value: 33 },
        { player: 'Charlie', rank: 3, value: 0 },
      ]);
  });
});
