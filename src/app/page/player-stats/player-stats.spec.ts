import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { DraftPlayer, DraftSession, Match } from 'app/model/model';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { SettingsService } from 'app/service/settings.service';
import { BehaviorSubject } from 'rxjs';
import { PlayerStats } from './player-stats';

describe('PlayerStats', () => {
  let component: PlayerStats;
  let fixture: ComponentFixture<PlayerStats>;
  const currentYear = new Date().getFullYear();
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  const drafts = signal([
    new DraftSession('current', new Date(currentYear, 1, 1), [new DraftPlayer('Alice', 'WU')]),
    new DraftSession('previous', new Date(currentYear - 1, 1, 1), [new DraftPlayer('Alice', 'BR')]),
  ]);
  const matches = signal([
    new Match(1, 'Alice', 'Bob', 2, 1, new Date(currentYear - 2, 1, 1), 'match-only-year'),
  ]);

  beforeEach(async () => {
    params = new BehaviorSubject(convertToParamMap({}));
    await TestBed.configureTestingModule({
      imports: [PlayerStats],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: params } },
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

  it('includes drafts from every year when all-time is selected', () => {
    component.selection.players.set(['Alice']);
    component.selection.year.set(null);

    expect(component.draftPlayers()['Alice'].map(draft => draft.draftId)).toEqual(['current', 'previous']);
  });

  it('uses named routes to update the shared player selection', () => {
    params.next(convertToParamMap({ name: 'Alice,Bob' }));
    expect(TestBed.inject(SettingsService).players()).toEqual(['Alice', 'Bob']);

    params.next(convertToParamMap({ name: 'Bob' }));
    expect(component.selection.players()).toEqual(['Bob']);
  });

  it('keeps shared selections when returning to the generic player page', async () => {
    component.selection.players.set(['Alice']);
    component.selection.year.set(null);
    fixture.destroy();

    const nextFixture = TestBed.createComponent(PlayerStats);
    await nextFixture.whenStable();

    expect(nextFixture.componentInstance.selection.players()).toEqual(['Alice']);
    expect(nextFixture.componentInstance.selection.year()).toBeNull();
    expect(nextFixture.componentInstance.draftPlayers()['Alice']).toHaveLength(2);
  });

  it('updates the shared selection and route when removing a player', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.selection.players.set(['Alice', 'Bob']);

    component.removePlayer('Alice');
    expect(component.selection.players()).toEqual(['Bob']);
    expect(navigate).toHaveBeenLastCalledWith(['/player', 'Bob']);

    component.removePlayer('Bob');
    expect(component.selection.players()).toEqual([]);
    expect(navigate).toHaveBeenLastCalledWith(['/player']);
  });
});
