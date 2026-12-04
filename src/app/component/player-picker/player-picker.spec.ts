import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Select } from 'primeng/select';
import { PlayerPicker } from './player-picker';

describe('PlayerPicker', () => {
  let fixture: ComponentFixture<PlayerPicker>;
  let show: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlayerPicker],
    }).compileComponents();

    show = vi.spyOn(Select.prototype, 'show').mockImplementation(() => {});
    fixture = TestBed.createComponent(PlayerPicker);
  });

  afterEach(() => {
    show.mockRestore();
  });

  it('opens the picker by default when no players are selected', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    expect(show).toHaveBeenCalled();
  });

  it('can leave the picker closed when an empty selection means all players', async () => {
    fixture.componentRef.setInput('autoOpenWhenEmpty', false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(show).not.toHaveBeenCalled();
  });
});
