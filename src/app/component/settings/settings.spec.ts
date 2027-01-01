import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PlayerPicker } from 'app/component/player-picker/player-picker';
import { DraftSession } from 'app/model/model';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { SettingsService } from 'app/service/settings.service';
import { Select } from 'primeng/select';
import { Settings } from './settings';

describe('Settings', () => {
  let fixture: ComponentFixture<Settings>;
  const currentYear = new Date().getFullYear();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Settings],
      providers: [
        {
          provide: DraftService,
          useValue: {
            drafts: signal([
              new DraftSession('previous', new Date(currentYear - 1, 1, 1), []),
              new DraftSession('same-year', new Date(currentYear - 1, 2, 1), []),
            ]),
          },
        },
        { provide: PlayerService, useValue: { players: signal(['Alice', 'Bob']) } },
      ],
    })
      .overrideComponent(PlayerPicker, { set: { template: '' } })
      .compileComponents();
    fixture = TestBed.createComponent(Settings);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('offers all-time and unique draft years and updates the shared year', () => {
    const selection = TestBed.inject(SettingsService);
    expect(selection.year()).toBe(currentYear);
    expect(fixture.componentInstance.availableYears()).toEqual([
      { label: 'Tout les temps', value: null },
      { label: String(currentYear), value: currentYear },
      { label: String(currentYear - 1), value: currentYear - 1 },
    ]);

    fixture.debugElement.query(By.directive(Select)).triggerEventHandler('ngModelChange', null);
    expect(selection.year()).toBeNull();
  });

  it('shares player changes and restores selections in a new selector', async () => {
    const selection = TestBed.inject(SettingsService);
    const emit = vi.fn();
    fixture.componentInstance.playersChange.subscribe(emit);
    fixture.debugElement.query(By.directive(PlayerPicker)).triggerEventHandler('namesChange', ['Alice', '', 'Bob']);
    expect(selection.players()).toEqual(['Alice', 'Bob']);
    expect(emit).toHaveBeenCalledWith(['Alice', 'Bob']);

    selection.year.set(null);
    fixture.destroy();
    const nextFixture = TestBed.createComponent(Settings);
    nextFixture.detectChanges();
    await nextFixture.whenStable();

    expect(nextFixture.componentInstance.selection.year()).toBeNull();
    expect(nextFixture.debugElement.query(By.directive(PlayerPicker)).componentInstance.names()).toEqual(['Alice', 'Bob']);
  });
});
