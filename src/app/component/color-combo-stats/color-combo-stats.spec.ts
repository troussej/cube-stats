import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DraftPlayer } from 'app/model/model';
import { ColorComboStats } from './color-combo-stats';

describe('ColorComboStats', () => {
  let fixture: ComponentFixture<ColorComboStats>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ColorComboStats] })
      .overrideComponent(ColorComboStats, { set: { template: '' } })
      .compileComponents();
    fixture = TestBed.createComponent(ColorComboStats);
  });

  it('counts drafts by main color combination and keeps match-based winrates', () => {
    fixture.componentRef.setInput('players', [
      new DraftPlayer('Alice', 'WU(B) aggro', '', 2, 1, 0),
      new DraftPlayer('Bob', 'UW control', '', 1, 0, 0),
      new DraftPlayer('Charlie', 'BR combo', '', 2, 0, 0),
      new DraftPlayer('Dana', 'UG ramp', '', 0, 0, 0),
      new DraftPlayer('Eve', '', '', 1, 0, 0),
    ]);

    const component = fixture.componentInstance;
    expect(component.chartData().labels).toEqual(['BR', 'UG', 'WU']);
    expect(component.chartData().datasets[0].label).toBe('Drafts');
    expect(component.chartData().datasets[0].data).toEqual([1, 1, 2]);
    expect(component.chartData().datasets[1].data).toEqual([100, 0, 75]);
    expect(component.chartDescription()).toContain('WU : 2 drafts, 75% de victoire');

    fixture.componentRef.setInput('sortOrder', 'winrate');
    expect(component.chartData().labels).toEqual(['UG', 'WU', 'BR']);
  });

  it('can fill a fixed-height container without changing the default aspect ratio', () => {
    expect(fixture.componentInstance.options()?.maintainAspectRatio).toBe(true);
    fixture.componentRef.setInput('fillHeight', true);
    expect(fixture.componentInstance.options()?.maintainAspectRatio).toBe(false);
  });
});
