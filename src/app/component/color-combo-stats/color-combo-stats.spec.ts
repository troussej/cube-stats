import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DraftPlayer } from 'app/model/model';
import { Chart, ScriptableContext } from 'chart.js';
import { vi } from 'vitest';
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

  it('colors each draft bar by its combination after sorting', () => {
    fixture.componentRef.setInput('players', [
      new DraftPlayer('Alice', 'W aggro', '', 2, 0, 0),
      new DraftPlayer('Bob', 'BR control', '', 1, 1, 0),
      new DraftPlayer('Charlie', 'WUB combo', '', 0, 1, 0),
      new DraftPlayer('Dana', 'WUBRG combo', '', 0, 1, 0),
      new DraftPlayer('Eve', 'U control', '', 1, 0, 0),
      new DraftPlayer('Frank', 'B control', '', 1, 0, 0),
      new DraftPlayer('Grace', 'R aggro', '', 1, 0, 0),
      new DraftPlayer('Henry', 'G aggro', '', 1, 0, 0),
    ]);

    const component = fixture.componentInstance;
    const addColorStop = vi.fn();
    const gradient: CanvasGradient = { addColorStop };
    const createLinearGradient = vi.fn(() => gradient);
    const chart: Chart<'bar'> = Object.create(Chart.prototype);
    Object.assign(chart, {
      chartArea: { top: 0, bottom: 100, left: 0, right: 100, width: 100, height: 100 },
      ctx: { createLinearGradient },
      scales: { y: { getPixelForValue: (value: number) => 100 - value * 10 } },
    });
    const context = (index: number) => ({ dataIndex: index, chart }) as ScriptableContext<'bar'>;

    for (const order of ['drafts', 'winrate']) {
      fixture.componentRef.setInput('sortOrder', order);
      const data = component.chartData();
      const color = data.datasets[0].backgroundColor;
      if (typeof color !== 'function') {
        throw new Error('Expected a scriptable draft bar color');
      }
      for (const singleColor of ['W', 'U', 'B', 'R', 'G'] as const) {
        expect(color(context(data.labels.indexOf(singleColor)))).toBe(component.config.colors[singleColor]);
      }
      expect(color(context(data.labels.indexOf('BR')))).toBe(gradient);
      expect(createLinearGradient).toHaveBeenLastCalledWith(0, 100, 0, 90);
      expect(addColorStop).toHaveBeenCalledWith(0, component.config.colors.B);
      expect(addColorStop).toHaveBeenCalledWith(1, component.config.colors.R);
      expect(color(context(data.labels.indexOf('WUB')))).toBe('#D4AF37');
      expect(color(context(data.labels.indexOf('WUBRG')))).toBe('#D4AF37');
    }
  });
});
