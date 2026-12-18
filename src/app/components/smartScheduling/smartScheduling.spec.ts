import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SmartScheduling } from './smartScheduling';

describe('SmartScheduling', () => {
  let component: SmartScheduling;
  let fixture: ComponentFixture<SmartScheduling>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SmartScheduling],
    }).compileComponents();

    fixture = TestBed.createComponent(SmartScheduling);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
