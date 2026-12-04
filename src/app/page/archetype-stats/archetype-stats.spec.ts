import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PlayerPicker } from 'app/component/player-picker/player-picker';
import { Settings } from 'app/component/settings/settings';
import { DraftPlayer, DraftSession } from 'app/model/model';
import moment from 'moment';
import { ArchetypeStats } from './archetype-stats';

describe('ArchetypeStats', () => {
  let component: ArchetypeStats;
  let fixture: ComponentFixture<ArchetypeStats>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArchetypeStats],
    })
      .overrideComponent(PlayerPicker, { set: { template: '' } })
      .compileComponents();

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

  it('displays spaces in chart labels without splitting or changing the underlying tags', () => {
    component.config.archetypes.macro.push('show_and_tell');
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU show and tell draw 7', '', 2, 1, 0),
      ]),
    ]);

    expect(component.macroArchetypesData().archetypes).toEqual({ Show_and_tell: { wins: 2, matches: 3 } });
    expect(component.archetypesData().archetypes).toEqual({ Draw_7: { wins: 2, matches: 3 } });
    expect(component.macroChartData().labels).toEqual(['Show and tell']);
    expect(component.chartData().labels).toEqual(['Draw 7']);
    expect(component.chartData().datasets[0].data).toEqual([3]);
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
    expect(component.macroArchetypesData().archetypes['Combo']).toBeUndefined();
    component.settings.year.set(2000);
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

  it('filters both charts by selected players, year and the current-year cutoff', () => {
    const year = component.currentYear;
    component.cutoffDate = moment(new Date(year, 4, 1));
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(year, 6, 1), [
        new DraftPlayer('Alice', 'WU aggro storm', '', 2, 1, 0),
        new DraftPlayer('Bob', 'BR control reanimator', '', 1, 1, 0),
      ]),
      new DraftSession('earlier', new Date(year, 2, 1), [
        new DraftPlayer('Alice', 'UG combo tokens', '', 1, 0, 0),
      ]),
      new DraftSession('previous', new Date(year - 1, 11, 1), [
        new DraftPlayer('Alice', 'RG midrange lands', '', 0, 1, 0),
      ]),
    ]);

    expect(component.macroArchetypesData().archetypes).toEqual({
      Aggro: { wins: 2, matches: 3 },
      Control: { wins: 1, matches: 2 },
    });
    expect(component.archetypesData().archetypes).toEqual({
      Storm: { wins: 2, matches: 3 },
      Reanimator: { wins: 1, matches: 2 },
    });

    component.settings.players.set(['Alice']);
    expect(component.macroArchetypesData().archetypes).toEqual({ Aggro: { wins: 2, matches: 3 } });
    expect(component.archetypesData().archetypes).toEqual({ Storm: { wins: 2, matches: 3 } });

    component.actif.set(false);
    expect(component.macroArchetypesData().archetypes['Combo']).toEqual({ wins: 1, matches: 1 });
    expect(component.macroArchetypesData().archetypes['Midrange']).toBeUndefined();

    component.actif.set(true);
    component.settings.year.set(year - 1);
    expect(component.macroArchetypesData().archetypes).toEqual({ Midrange: { wins: 0, matches: 1 } });
    expect(component.archetypesData().archetypes).toEqual({ Lands: { wins: 0, matches: 1 } });

    component.settings.year.set(null);
    component.settings.players.set([]);
    expect(Object.keys(component.macroArchetypesData().archetypes)).toEqual(['Aggro', 'Control', 'Combo', 'Midrange']);
    expect(Object.keys(component.archetypesData().archetypes)).toEqual(['Storm', 'Reanimator', 'Tokens', 'Lands']);
  });

  it('shows the recent-month switch only for the current year', () => {
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(Settings))).toBeTruthy();
    expect(fixture.debugElement.query(By.directive(PlayerPicker)).componentInstance.autoOpenWhenEmpty()).toBe(false);
    expect(fixture.nativeElement.querySelector('#archetype-recent-switch')).toBeTruthy();

    component.settings.year.set(component.currentYear - 1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#archetype-recent-switch')).toBeNull();

    component.settings.year.set(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#archetype-recent-switch')).toBeNull();
  });
});
