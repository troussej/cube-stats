import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DraftPlayer, DraftSession } from 'app/model/model';
import { ArchetypeStats } from './archetype-stats';

describe('ArchetypeStats', () => {
  let component: ArchetypeStats;
  let fixture: ComponentFixture<ArchetypeStats>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArchetypeStats],
    }).compileComponents();

    fixture = TestBed.createComponent(ArchetypeStats);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('excludes macro archetypes while retaining other archetypes', () => {
    expect(component.extractArchetypes('WU Aggro/control COMBO/Midrange reanimator')).toEqual(['Reanimator']);
  });

  it('charts macro archetypes with the same date filter and match-based winrate as themes', () => {
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU Aggro/reanimator', '', 2, 1, 0),
        new DraftPlayer('Bob', 'BR CONTROL/aggro', '', 1, 1, 1),
      ]),
      new DraftSession('old', new Date(2000, 0, 1), [
        new DraftPlayer('Charlie', 'UG combo', '', 2, 0, 0),
      ]),
    ]);

    expect(component.macroArchetypesData()).toEqual({
      archetypes: { Aggro: { wins: 3, matches: 6 }, Control: { wins: 1, matches: 3 } },
      total: 9,
    });
    expect(component.macroChartData().labels).toEqual(['Control', 'Aggro']);
    expect(component.macroChartData().datasets[1].data).toEqual([33, 50]);

    component.actif.set(false);
    expect(component.macroArchetypesData().archetypes['Combo']).toEqual({ wins: 2, matches: 2 });
  });

  it('groups decks without a macro archetype in the Autres column', () => {
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU reanimator', '', 2, 1, 0),
        new DraftPlayer('Bob', 'BR', '', 1, 1, 1),
        new DraftPlayer('Charlie', 'UG aggro/reanimator', '', 2, 0, 0),
      ]),
    ]);

    expect(component.macroArchetypesData().archetypes).toEqual({
      Autres: { wins: 3, matches: 6 },
      Aggro: { wins: 2, matches: 2 },
    });
    expect(component.macroChartData().labels).toEqual(['Aggro', 'Autres']);
    expect(component.macroChartData().datasets[0].data).toEqual([2, 6]);
    expect(component.macroChartData().datasets[1].data).toEqual([100, 50]);
  });
});
