import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { PlayerPicker } from 'app/component/player-picker/player-picker';
import { Settings } from 'app/component/settings/settings';
import { ColorComboStats } from 'app/component/color-combo-stats/color-combo-stats';
import { extractDeckArchetypes } from 'app/model/deck-archetypes';
import { DraftPlayer, DraftSession } from 'app/model/model';
import moment from 'moment';
import { BaseChartDirective } from 'ng2-charts';
import { Fieldset } from 'primeng/fieldset';
import { vi } from 'vitest';
import { ArchetypeStats } from './archetype-stats';

describe('ArchetypeStats', () => {
  let component: ArchetypeStats;
  let fixture: ComponentFixture<ArchetypeStats>;

  beforeEach(async () => {
    if (typeof ResizeObserver === 'undefined') {
      vi.stubGlobal('ResizeObserver', class {
        observe() {}
        unobserve() {}
        disconnect() {}
      });
    }
    await TestBed.configureTestingModule({
      imports: [ArchetypeStats],
      providers: [provideRouter([])],
    })
      .overrideComponent(PlayerPicker, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(ArchetypeStats);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('excludes macro archetypes while retaining other archetypes', () => {
    expect(extractDeckArchetypes('WU Aggro/control COMBO/Midrange reanimator', component.config).themes).toEqual(['Reanimator']);
  });

  it('displays spaces in chart labels without splitting or changing the underlying tags', () => {
    component.config.archetypes.macro.push('show_and_tell');
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU show and tell draw 7', '', 2, 1, 0),
      ]),
    ]);

    expect(component.macroArchetypesData().archetypes).toEqual({ Show_and_tell: { drafts: 1, wins: 2, matches: 3 } });
    expect(component.archetypesData().archetypes).toEqual({ Draw_7: { drafts: 1, wins: 2, matches: 3 } });
    expect(component.macroChartData().labels).toEqual(['Show and tell']);
    expect(component.chartData().labels).toEqual(['Draw 7']);
    expect(component.chartData().datasets[0].data).toEqual([1]);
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
      archetypes: { Aggro: { drafts: 2, wins: 3, matches: 6 }, Control: { drafts: 1, wins: 1, matches: 3 } },
      total: 2,
    });
    expect(component.macroChartData().labels).toEqual(['Control', 'Aggro']);
    expect(component.macroChartData().datasets[1].data).toEqual([33, 50]);

    component.actif.set(false);
    expect(component.macroArchetypesData().archetypes['Combo']).toBeUndefined();
    component.settings.year.set(2000);
    expect(component.macroArchetypesData().archetypes['Combo']).toEqual({ drafts: 1, wins: 2, matches: 2 });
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
      Autres: { drafts: 2, wins: 3, matches: 6 },
      Aggro: { drafts: 1, wins: 2, matches: 2 },
    });
    expect(component.macroChartData().labels).toEqual(['Aggro', 'Autres']);
    expect(component.macroChartData().datasets[0].data).toEqual([1, 2]);
    expect(component.macroChartData().datasets[1].data).toEqual([100, 50]);
  });

  it('keeps WUBRG colors assigned to archetypes when sorting and filtering', () => {
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU aggro', '', 0, 1, 0),
        new DraftPlayer('Bob', 'BR control', '', 1, 0, 0),
        new DraftPlayer('Charlie', 'UG combo', '', 1, 1, 0),
        new DraftPlayer('Dana', 'RG midrange', '', 2, 1, 0),
        new DraftPlayer('Eve', 'W tokens', '', 0, 1, 0),
      ]),
    ]);

    const expected = {
      Aggro: component.config.colors.W,
      Control: component.config.colors.U,
      Combo: component.config.colors.B,
      Midrange: component.config.colors.R,
      Autres: component.config.colors.G,
    };
    const chartColors = () => {
      const chart = component.macroChartData();
      return Object.fromEntries(chart.archetypeKeys.map((key, index) =>
        [key, chart.datasets[0].backgroundColor[index]]));
    };

    expect(chartColors()).toEqual(expected);
    component.sortOrder.set('winrate');
    expect(chartColors()).toEqual(expected);
    component.selectedArchetypes.set(['Control', 'Autres']);
    expect(chartColors()).toEqual({ Control: expected.Control, Autres: expected.Autres });
    component.selectedArchetypes.set(['Midrange']);
    expect(chartColors()).toEqual({ Midrange: expected.Midrange });
  });

  it('counts drafts once per tag while keeping winrates match-based', () => {
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU aggro/aggro storm/storm', '', 2, 1, 0),
        new DraftPlayer('Bob', 'BR combo storm reanimator', '', 1, 0, 0),
        new DraftPlayer('Charlie', 'UG control', '', 0, 0, 0),
      ]),
    ]);

    expect(component.archetypesData().archetypes['Storm']).toEqual({ drafts: 2, wins: 3, matches: 4 });
    expect(component.macroArchetypesData().archetypes['Aggro']).toEqual({ drafts: 1, wins: 2, matches: 3 });
    expect(component.macroArchetypesData().archetypes['Control']).toEqual({ drafts: 1, wins: 0, matches: 0 });
    expect(component.chartData().datasets[0].label).toBe('Drafts');
    expect(component.chartData().datasets[0].data).toEqual([1, 2]);
    expect(component.chartData().datasets[1].data).toEqual([100, 75]);
    expect(component.formatDraftsTooltip(2)).toBe('Nb: 2/3 (67%)');

    component.selectedArchetypes.set(['Aggro']);
    expect(component.filteredDecks()).toHaveLength(1);
    expect(component.formatDraftsTooltip(1)).toBe('Nb: 1/1 (100%)');
    component.settings.players.set(['Nobody']);
    expect(component.formatDraftsTooltip(0)).toBe('Nb: 0/0 (0%)');
  });

  it('filters both charts by selected players, year and the current-year cutoff', () => {
    const year = component.currentYear;
    component.actif.set(true);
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
      Aggro: { drafts: 1, wins: 2, matches: 3 },
      Control: { drafts: 1, wins: 1, matches: 2 },
    });
    expect(component.archetypesData().archetypes).toEqual({
      Storm: { drafts: 1, wins: 2, matches: 3 },
      Reanimator: { drafts: 1, wins: 1, matches: 2 },
    });

    component.settings.players.set(['Alice']);
    expect(component.macroArchetypesData().archetypes).toEqual({ Aggro: { drafts: 1, wins: 2, matches: 3 } });
    expect(component.archetypesData().archetypes).toEqual({ Storm: { drafts: 1, wins: 2, matches: 3 } });

    component.actif.set(false);
    expect(component.macroArchetypesData().archetypes['Combo']).toEqual({ drafts: 1, wins: 1, matches: 1 });
    expect(component.macroArchetypesData().archetypes['Midrange']).toBeUndefined();

    component.actif.set(true);
    component.settings.year.set(year - 1);
    expect(component.macroArchetypesData().archetypes).toEqual({ Midrange: { drafts: 1, wins: 0, matches: 1 } });
    expect(component.archetypesData().archetypes).toEqual({ Lands: { drafts: 1, wins: 0, matches: 1 } });

    component.settings.year.set(null);
    component.settings.players.set([]);
    expect(Object.keys(component.macroArchetypesData().archetypes)).toEqual(['Aggro', 'Control', 'Combo', 'Midrange']);
    expect(Object.keys(component.archetypesData().archetypes)).toEqual(['Storm', 'Reanimator', 'Tokens', 'Lands']);
  });

  it('applies year, recent-month, player and archetype filters to the color-combo chart', () => {
    const year = component.currentYear;
    component.cutoffDate = moment(new Date(year, 4, 1));
    component.actif.set(true);
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(year, 6, 1), [
        new DraftPlayer('Alice', 'WU aggro', '', 2, 1, 0),
        new DraftPlayer('Bob', 'BR control', '', 1, 1, 0),
      ]),
      new DraftSession('earlier', new Date(year, 2, 1), [
        new DraftPlayer('Alice', 'UG combo', '', 1, 0, 0),
      ]),
      new DraftSession('previous', new Date(year - 1, 11, 1), [
        new DraftPlayer('Alice', 'RG midrange', '', 0, 1, 0),
      ]),
    ]);
    fixture.detectChanges();
    const tabs = fixture.nativeElement.querySelectorAll('[role="tab"]');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(fixture.nativeElement.querySelector('p-tabpanel[value="themes"] h2')).toBeNull();
    expect(fixture.debugElement.query(By.directive(ColorComboStats))).toBeNull();
    tabs[1].click();
    fixture.detectChanges();
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(fixture.nativeElement.querySelector('app-color-combo-stats h2')).toBeNull();
    const colorChart = fixture.debugElement.query(By.directive(ColorComboStats)).componentInstance as ColorComboStats;
    expect(colorChart.chartData().labels).toEqual(['WU', 'BR']);
    component.sortOrder.set('winrate');
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['BR', 'WU']);
    component.sortOrder.set('drafts');
    fixture.detectChanges();

    component.settings.players.set(['Alice']);
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['WU']);
    component.actif.set(false);
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['WU', 'UG']);

    component.actif.set(true);
    component.settings.year.set(year - 1);
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['RG']);

    component.settings.year.set(null);
    component.settings.players.set([]);
    component.selectedArchetypes.set(['Aggro']);
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['WU']);
    tabs[0].click();
    fixture.detectChanges();
    tabs[1].click();
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['WU']);
    component.selectedArchetypes.set(['Aggro', 'Control']);
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['WU', 'BR']);
    component.selectedArchetypes.set([]);
    fixture.detectChanges();
    expect(colorChart.chartData().labels).toEqual(['WU', 'BR', 'UG', 'RG']);
  });

  it('filters all charts by decks containing the selected main colors and combines other filters', () => {
    const year = component.currentYear;
    component.draftService.drafts.set([
      new DraftSession('current', new Date(year, 6, 1), [
        new DraftPlayer('Alice', 'W(U) aggro storm', '', 2, 1, 0),
        new DraftPlayer('Alice', 'UW(B) control reanimator', '', 1, 1, 0),
        new DraftPlayer('Bob', 'wuU aggro storm', '', 2, 1, 0),
        new DraftPlayer('Cara', 'WUB combo tokens', '', 1, 0, 0),
        new DraftPlayer('Dana', 'UG control lands', '', 1, 1, 0),
      ]),
      new DraftSession('previous', new Date(year - 1, 6, 1), [
        new DraftPlayer('Alice', 'WU combo tokens', '', 1, 0, 0),
      ]),
    ]);
    fixture.detectChanges();

    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('fieldset[aria-labelledby="color-filter-label"] button[aria-pressed]');
    const clearButton: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[aria-label="Effacer les filtres de couleurs"]');
    expect(Array.from(buttons, button => button.getAttribute('aria-label')))
      .toEqual(['Blanc', 'Bleu', 'Noir', 'Rouge', 'Vert']);
    expect(Array.from(buttons, button => button.querySelector('i')?.classList.contains('ms'))).toEqual([true, true, true, true, true]);
    expect(clearButton.disabled).toBe(true);
    expect(component.filteredDecks()).toHaveLength(5);

    fixture.nativeElement.querySelectorAll('[role="tab"]')[1].click();
    fixture.detectChanges();
    const colorChart = fixture.debugElement.query(By.directive(ColorComboStats)).componentInstance as ColorComboStats;
    buttons[0].click();
    fixture.detectChanges();
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(component.filteredDecks().map(deck => deck.player.deck))
      .toEqual(['W(U) aggro storm', 'UW(B) control reanimator', 'wuU aggro storm', 'WUB combo tokens']);
    expect(component.macroChartData().labels).toEqual(['Control', 'Combo', 'Aggro']);
    expect(component.chartData().labels).toEqual(['Reanimator', 'Tokens', 'Storm']);
    expect(colorChart.chartData().labels).toEqual(['W', 'WUB', 'WU']);

    buttons[1].click();
    fixture.detectChanges();
    expect(component.filteredDecks().map(deck => deck.player.deck))
      .toEqual(['UW(B) control reanimator', 'wuU aggro storm', 'WUB combo tokens']);
    expect(component.macroChartData().labels).toEqual(['Control', 'Aggro', 'Combo']);
    expect(component.chartData().labels).toEqual(['Reanimator', 'Storm', 'Tokens']);
    expect(colorChart.chartData().labels).toEqual(['WUB', 'WU']);
    expect(colorChart.chartData().datasets[0].data).toEqual([1, 2]);

    buttons[1].click();
    fixture.detectChanges();
    expect(component.selectedColors()).toEqual(['W']);
    expect(colorChart.chartData().labels).toEqual(['W', 'WUB', 'WU']);
    buttons[1].click();
    fixture.detectChanges();

    component.settings.year.set(year - 1);
    fixture.detectChanges();
    expect(component.macroChartData().labels).toEqual(['Combo']);
    expect(component.chartData().labels).toEqual(['Tokens']);
    expect(colorChart.chartData().datasets[0].data).toEqual([1]);

    component.settings.year.set(year);
    component.settings.players.set(['Alice']);
    component.selectedArchetypes.set(['Control']);
    fixture.detectChanges();
    expect(component.filteredDecks().map(deck => deck.player.deck)).toEqual(['UW(B) control reanimator']);
    expect(component.macroChartData().labels).toEqual(['Control']);
    expect(component.chartData().labels).toEqual(['Reanimator']);
    expect(colorChart.chartData().datasets[0].data).toEqual([1]);

    buttons[2].click();
    fixture.detectChanges();
    expect(component.filteredDecks()).toHaveLength(0);
    expect(component.macroChartData().labels).toEqual([]);
    expect(component.chartData().labels).toEqual([]);
    expect(colorChart.chartData().labels).toEqual([]);
    clearButton.click();
    fixture.detectChanges();
    expect(component.selectedColors()).toEqual([]);
    expect(clearButton.disabled).toBe(true);
    expect(component.selectedArchetypes()).toEqual(['Control']);
    expect(component.filteredDecks().map(deck => deck.player.deck)).toEqual(['UW(B) control reanimator']);
  });

  it('filters decks by any selected archetype, including unclassified decks', () => {
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU aggro storm', '', 2, 1, 0),
        new DraftPlayer('Alice', 'BR control/aggro reanimator', '', 1, 1, 0),
        new DraftPlayer('Alice', 'UG combo storm', '', 1, 0, 0),
        new DraftPlayer('Alice', 'RG tokens', '', 0, 1, 0),
      ]),
    ]);

    component.selectedArchetypes.set(['Control', 'Autres']);
    expect(component.archetypesData().archetypes).toEqual({
      Reanimator: { drafts: 1, wins: 1, matches: 2 },
      Tokens: { drafts: 1, wins: 0, matches: 1 },
    });
    expect(component.macroArchetypesData().archetypes).toEqual({
      Control: { drafts: 1, wins: 1, matches: 2 },
      Autres: { drafts: 1, wins: 0, matches: 1 },
    });
    expect(component.macroChartData().labels).not.toContain('Aggro');
    expect(component.filteredDecks()).toHaveLength(2);

    component.toggleArchetype('Aggro');
    expect(component.archetypesData().archetypes['Storm']).toEqual({ drafts: 1, wins: 2, matches: 3 });
    expect(component.archetypesData().archetypes['Reanimator']).toEqual({ drafts: 1, wins: 1, matches: 2 });
    expect(component.macroArchetypesData().archetypes['Aggro']).toEqual({ drafts: 2, wins: 3, matches: 5 });
    expect(component.macroChartData().labels).toContain('Aggro');
    component.selectedArchetypes.set(['Control']);
    component.toggleArchetype('Control');
    expect(component.selectedArchetypes()).toEqual([]);
    expect(component.filteredDecks()).toHaveLength(4);
    expect(component.macroArchetypesData().archetypes['Combo']).toEqual({ drafts: 1, wins: 1, matches: 1 });
    expect(component.archetypesData().archetypes['Storm']).toEqual({ drafts: 2, wins: 3, matches: 4 });
  });

  it('toggles archetype filters using pressed buttons', () => {
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU aggro storm', '', 2, 1, 0),
        new DraftPlayer('Bob', 'UG combo tokens', '', 1, 0, 0),
      ]),
    ]);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('fieldset[aria-labelledby="archetype-filter-label"] button[aria-pressed]');
    const clearButton: HTMLButtonElement = fixture.nativeElement.querySelector('button[aria-label="Effacer les filtres d\'archétypes"]');
    expect(buttons.length).toBe(5);
    expect(Array.from(buttons, button => (button as HTMLElement).style.getPropertyValue('--filter-color')))
      .toEqual([component.config.colors.W, component.config.colors.U, component.config.colors.B,
        component.config.colors.R, component.config.colors.G]);
    expect(buttons[0].textContent.trim()).toBe('Aggro');
    expect(Array.from(buttons, button => (button as Element).getAttribute('aria-pressed')))
      .toEqual(['false', 'false', 'false', 'false', 'false']);
    expect(component.selectedArchetypes()).toEqual([]);
    expect(clearButton.disabled).toBe(true);
    expect(component.filteredDecks()).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Archétypes (2 decks)');
    expect(component.macroChartData().labels).toContain('Combo');

    buttons[0].click();
    fixture.detectChanges();
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[0].style.getPropertyValue('--filter-color')).toBe(component.config.colors.W);
    expect(component.selectedArchetypes()).toContain('Aggro');
    expect(component.selectedArchetypes()).toEqual(['Aggro']);
    expect(component.filteredDecks()).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Archétypes (1 decks)');
    expect(component.macroChartData().labels).toEqual(['Aggro']);
    expect(clearButton.disabled).toBe(false);

    clearButton.click();
    fixture.detectChanges();
    expect(component.selectedArchetypes()).toEqual([]);
    expect(clearButton.disabled).toBe(true);
    expect(component.filteredDecks()).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Archétypes (2 decks)');
    expect(component.macroChartData().labels).toContain('Combo');
    expect(Array.from(buttons, button => (button as Element).getAttribute('aria-pressed')))
      .toEqual(['false', 'false', 'false', 'false', 'false']);

    buttons[0].click();
    fixture.detectChanges();
    buttons[0].click();
    fixture.detectChanges();
    expect(component.selectedArchetypes()).toEqual([]);
    expect(component.filteredDecks()).toHaveLength(2);
  });

  it('selects only the archetype of a clicked chart bar', () => {
    component.draftService.drafts.set([
      new DraftSession('recent', new Date(), [
        new DraftPlayer('Alice', 'WU aggro storm', '', 2, 1, 0),
        new DraftPlayer('Bob', 'BR control reanimator', '', 1, 1, 0),
        new DraftPlayer('Charlie', 'UG tokens', '', 0, 1, 0),
      ]),
    ]);
    component.sortOrder.set('winrate');
    component.selectedArchetypes.set(['Aggro', 'Control']);
    fixture.detectChanges();

    const chart = fixture.debugElement.queryAll(By.directive(BaseChartDirective))[0].injector.get(BaseChartDirective);
    chart.chartClick.emit({ active: [] });
    expect(component.selectedArchetypes()).toEqual(['Aggro', 'Control']);

    chart.chartClick.emit({ active: [{ index: component.macroChartData().labels.indexOf('Control'), datasetIndex: 1 }] });
    fixture.detectChanges();
    expect(component.selectedArchetypes()).toEqual(['Control']);
    expect(component.filteredDecks().map(deck => deck.player.name)).toEqual(['Bob']);
    expect(fixture.nativeElement.querySelectorAll('fieldset[aria-labelledby="archetype-filter-label"] button[aria-pressed]')[1]
      .getAttribute('aria-pressed')).toBe('true');

    chart.chartClick.emit({ active: [{ index: 0, datasetIndex: 0 }] });
    expect(component.selectedArchetypes()).toEqual(['Control']);

    component.selectedArchetypes.set([]);
    chart.chartClick.emit({ active: [{ index: component.macroChartData().labels.indexOf('Autres'), datasetIndex: 0 }] });
    expect(component.selectedArchetypes()).toEqual(['Autres']);
    expect(component.filteredDecks().map(deck => deck.player.name)).toEqual(['Charlie']);
  });

  it('displays the filtered decks in a collapsed fieldset and updates the table with the filters', () => {
    const now = new Date();
    component.draftService.drafts.set([
      new DraftSession('recent', now, [
        new DraftPlayer('Alice', 'WU aggro storm', '', 2, 1, 0),
        new DraftPlayer('Bob', 'BR control reanimator', '', 1, 1, 1),
      ]),
      new DraftSession('previous', new Date(component.currentYear - 1, 0, 1), [
        new DraftPlayer('Alice', 'UG combo tokens', '', 1, 0, 0),
      ]),
    ]);
    fixture.detectChanges();

    const fieldset = fixture.debugElement.query(By.directive(Fieldset)).componentInstance as Fieldset;
    expect(fieldset.collapsed()).toBe(true);
    fieldset.collapsed.set(false);
    fixture.detectChanges();

    let rows = fixture.nativeElement.querySelectorAll('p-table tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Alice');
    expect(rows[0].textContent).toContain('2-1');
    expect(rows[1].textContent).toContain('Bob');

    component.settings.players.set(['Alice']);
    fixture.detectChanges();
    rows = fixture.nativeElement.querySelectorAll('p-table tbody tr');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('Alice');

    component.selectedArchetypes.set(['Combo']);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p-table tbody').textContent).toContain('Aucun deck');
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Archétypes (0 decks)');

    component.settings.year.set(component.currentYear - 1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p-table tbody').textContent).toContain('Alice');
    expect(component.filteredDecks()[0].player.deck).toBe('UG combo tokens');
  });

  it('does not open the player picker automatically', () => {
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(Settings))).toBeTruthy();
    expect(fixture.debugElement.query(By.directive(PlayerPicker)).componentInstance.autoOpenWhenEmpty()).toBe(false);
  });
});
