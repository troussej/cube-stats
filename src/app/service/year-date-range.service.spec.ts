import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DraftSession } from 'app/model/model';
import { ConfigService } from './config.service';
import { DraftService } from './drafts.service';
import { YearDateRangeService } from './year-date-range.service';

describe('YearDateRangeService', () => {
  let service: YearDateRangeService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ConfigService,
        YearDateRangeService,
        {
          provide: DraftService,
          useValue: {
            drafts: signal<DraftSession[]>([
              new DraftSession('later', new Date(2026, 3, 10), []),
              new DraftSession('first', new Date(2020, 4, 20), []),
            ]),
          },
        },
      ],
    });
    service = TestBed.inject(YearDateRangeService);
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 8, 15, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the year start separate from the active-window cutoff and clamps the end to today', () => {
    expect(service.getRange(2027, true)).toEqual({
      startDate: new Date(2027, 0, 1),
      activeStartDate: new Date(2027, 2, 15, 12),
      endDate: new Date(2027, 8, 15, 12),
    });
    expect(service.getRange(2027, false)).toEqual({
      startDate: new Date(2027, 0, 1),
      activeStartDate: new Date(2027, 0, 1),
      endDate: new Date(2027, 8, 15, 12),
    });

    vi.setSystemTime(new Date(2027, 1, 1, 12));
    expect(service.getRange(2027, true)).toEqual({
      startDate: new Date(2027, 0, 1),
      activeStartDate: new Date(2027, 0, 1),
      endDate: new Date(2027, 1, 1, 12),
    });
  });

  it('uses year end and bounds the active window to the selected year for past years', () => {
    expect(service.getRange(2026, true)).toEqual({
      startDate: new Date(2026, 0, 1),
      activeStartDate: new Date(2026, 5, 30, 23, 59, 59, 999),
      endDate: new Date(2026, 11, 31, 23, 59, 59, 999),
    });
  });

  it('uses the first draft as the all-time start and applies the active cutoff when enabled', () => {
    const now = new Date(2027, 8, 15, 12);
    expect(service.getRange(null, true)).toEqual({
      startDate: new Date(2020, 4, 20),
      activeStartDate: new Date(2027, 2, 15, 12),
      endDate: now,
    });
    expect(service.getRange(null, false)).toEqual({
      startDate: new Date(2020, 4, 20),
      activeStartDate: new Date(2020, 4, 20),
      endDate: now,
    });
  });

  it('includes dates from the first draft through the range end', () => {
    const range = service.getRange(null, false);

    expect(service.includesDate(new Date(1900, 0, 1), range)).toBe(false);
    expect(service.includesDate(new Date(2020, 4, 20), range)).toBe(true);
    expect(service.includesDate(new Date(2027, 8, 16), range)).toBe(false);
  });
});
