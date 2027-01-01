import { inject, Service } from '@angular/core';
import { ConfigService } from './config.service';
import { DraftService } from './drafts.service';
import moment from 'moment';

export type YearDateRange = {
  startDate: Date;
  activeStartDate: Date;
  endDate: Date;
};

@Service()
export class YearDateRangeService {
  private readonly config = inject(ConfigService).config;
  private readonly draftsService = inject(DraftService);

  public getRange(year: number | null, useActiveWindow: boolean): YearDateRange {
    const now = moment();
    const yearStart = year === null
      ? moment(this.firstDraftDate() ?? now.toDate())
      : moment([year]).startOf('year');
    const yearEnd = year === null ? now : moment([year]).endOf('year');
    const endDate = moment.min(yearEnd, now);
    const activeWindowStart = endDate.clone().subtract(this.config.nbMoisActif, 'months');
    const activeStartDate = useActiveWindow
      ? moment.max(yearStart, activeWindowStart)
      : yearStart;

    return {
      startDate: yearStart.toDate(),
      activeStartDate: activeStartDate.toDate(),
      endDate: endDate.toDate(),
    };
  }

  public includesDate(date: Date, range: YearDateRange): boolean {
    const value = moment(date);
    return !value.isBefore(range.startDate) && !value.isAfter(range.endDate);
  }

  private firstDraftDate(): Date | null {
    return this.draftsService.drafts().reduce<Date | null>(
      (earliest, draft) => !earliest || draft.date < earliest ? draft.date : earliest,
      null
    );
  }
}
