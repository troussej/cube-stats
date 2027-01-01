import { TestBed } from '@angular/core/testing';
import { ConfigService } from './config.service';
import { YearDateRangeService } from './year-date-range.service';

describe('YearDateRangeService', () => {
  let service: YearDateRangeService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ConfigService, YearDateRangeService],
    });
    service = TestBed.inject(YearDateRangeService);
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 8, 15, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses the year start or the active-window cutoff, and clamps the end to today', () => {
    expect(service.getRange(2027, true)).toEqual({
      startDate: new Date(2027, 2, 15, 12),
      endDate: new Date(2027, 8, 15, 12),
    });
    expect(service.getRange(2027, false)).toEqual({
      startDate: new Date(2027, 0, 1),
      endDate: new Date(2027, 8, 15, 12),
    });

    vi.setSystemTime(new Date(2027, 1, 1, 12));
    expect(service.getRange(2027, true)).toEqual({
      startDate: new Date(2027, 0, 1),
      endDate: new Date(2027, 1, 1, 12),
    });
  });

  it('uses year end and bounds the active window to the selected year for past years', () => {
    expect(service.getRange(2026, true)).toEqual({
      startDate: new Date(2026, 5, 30, 23, 59, 59, 999),
      endDate: new Date(2026, 11, 31, 23, 59, 59, 999),
    });
  });
});
