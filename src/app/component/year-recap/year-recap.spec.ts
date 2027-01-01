import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { DraftSession, Match } from 'app/model/model';
import { ConfigService } from 'app/service/config.service';
import { DraftService } from 'app/service/drafts.service';
import { PlayerService } from 'app/service/players.service';
import { Select } from 'primeng/select';
import { YearRecap } from './year-recap';

describe('YearRecap', () => {
  let fixture: ComponentFixture<YearRecap>;

  beforeEach(async () => {
    const year = new Date().getFullYear();

    await TestBed.configureTestingModule({
      imports: [YearRecap],
      providers: [
        provideRouter([]),
        ConfigService,
        PlayerService,
        {
          provide: DraftService,
          useValue: {
            drafts: signal<DraftSession[]>([]),
            matches: signal<Match[]>([
              new Match(1, 'Alice', 'Bob', 2, 1, new Date(year, 1, 1), 'current'),
              new Match(2, 'Alice', 'Bob', 2, 0, new Date(year, 1, 1), 'current'),
              new Match(1, 'Alice', 'Bob', 2, 1, new Date(year - 1, 1, 1), 'previous'),
            ]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(YearRecap);
    fixture.componentRef.setInput('year', year);
    await fixture.whenStable();
  });

  it('counts individual games from match scores in the selected year', () => {
    expect(fixture.componentInstance.yearStats()).toEqual({
      playerCount: 0,
      draftCount: 0,
      matchCount: 2,
      gameCount: 5,
      boosterCount: 0,
    });
  });

  it('offers available years and updates the recap when a year is selected', () => {
    const component = fixture.componentInstance;
    expect(component.availableYears()).toEqual([
      { label: String(new Date().getFullYear()), value: new Date().getFullYear() },
      { label: String(new Date().getFullYear() - 1), value: new Date().getFullYear() - 1 },
    ]);

    fixture.debugElement.query(By.directive(Select)).triggerEventHandler('ngModelChange', new Date().getFullYear() - 1);
    expect(component.year()).toBe(new Date().getFullYear() - 1);
    expect(component.yearStats().matchCount).toBe(1);
  });
});
