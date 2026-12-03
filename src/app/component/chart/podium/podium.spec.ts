import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Podium } from './podium';

describe('Podium', () => {
  let component: Podium;
  let fixture: ComponentFixture<Podium>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Podium],
    }).compileComponents();

    fixture = TestBed.createComponent(Podium);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('podiumData', []);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('sets the podium size to its minimum and maximum', () => {
    fixture.componentRef.setInput('podiumData', [
      { player: 'A', rank: 1, value: 10 },
      { player: 'B', rank: 2, value: 8 },
      { player: 'C', rank: 3, value: 6 },
    ]);

    component.setMaximumSize();
    expect(component.podiumSizeState()).toBe(3);

    component.setMinimumSize();
    expect(component.podiumSizeState()).toBe(1);
  });
});
