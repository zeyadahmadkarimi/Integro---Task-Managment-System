import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HelpCenter } from './helpCenter';

describe('HelpCenter', () => {
  let component: HelpCenter;
  let fixture: ComponentFixture<HelpCenter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [HelpCenter],
    }).compileComponents();

    fixture = TestBed.createComponent(HelpCenter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
