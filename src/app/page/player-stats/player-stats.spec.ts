import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DraftPlayer, DraftSession, Match } from 'app/model/model';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { PlayerStats } from './player-stats';

describe('PlayerStats', () => {
  let component: PlayerStats;
  let fixture: ComponentFixture<PlayerStats>;
  const currentYear = new Date().getFullYear();
  const drafts = signal([
    new DraftSession('current', new Date(currentYear, 1, 1), [new DraftPlayer('Alice', 'WU')]),
    new DraftSession('previous', new Date(currentYear - 1, 1, 1), [new DraftPlayer('Alice', 'BR')]),
  ]);
  const matches = signal([
    new Match(1, 'Alice', 'Bob', 2, 1, new Date(currentYear - 2, 1, 1), 'match-only-year'),
  ]);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlayerStats],
      providers: [
        provideRouter([]),
        {
          provide: DraftService,
          useValue: {
            drafts,
            matches,
          },
        },
        {
          provide: PlayerService,
          useValue: {
            players: signal(['Alice']),
            playersElo: signal([]),
            totalEloChange: () => null,
          },
        },
      ],
    })
      .overrideComponent(PlayerStats, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(PlayerStats);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the current year selected and offers all-time history', () => {
    expect(component.selectedYear()).toBe(currentYear);
    expect(component.availableYears()[0]).toEqual({ label: 'All-time', value: null });
    expect(component.availableYears().map(option => option.value)).not.toContain(currentYear - 2);
  });

  it('includes drafts from every year when all-time is selected', () => {
    component.names.set(['Alice']);
    component.selectedYear.set(null);

    expect(component.draftPlayers()['Alice'].map(draft => draft.draftId)).toEqual(['current', 'previous']);
  });
});
