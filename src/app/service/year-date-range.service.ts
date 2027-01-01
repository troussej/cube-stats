import { inject, Service } from '@angular/core';
import { ConfigService } from './config.service';
import moment from 'moment';

export type YearDateRange = {
  startDate: Date;
  endDate: Date;
};

@Service()
export class YearDateRangeService {
  private readonly config = inject(ConfigService).config;

  public getRange(year: number, useActiveWindow: boolean): YearDateRange {
    const yearStart = moment([year]).startOf('year');
    const yearEnd = moment([year]).endOf('year');
    const endDate = moment.min(yearEnd, moment());
    const startDate = useActiveWindow
      ? moment.max(yearStart, endDate.clone().subtract(this.config.nbMoisActif, 'months'))
      : yearStart;

    return {
      startDate: startDate.toDate(),
      endDate: endDate.toDate(),
    };
  }
}
