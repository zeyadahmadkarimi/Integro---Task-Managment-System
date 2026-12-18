import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DescriptionGenerator } from './descriptionGenerator';

describe('DescriptionGenerator', () => {
  let component: DescriptionGenerator;
  let fixture: ComponentFixture<DescriptionGenerator>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DescriptionGenerator],
    }).compileComponents();

    fixture = TestBed.createComponent(DescriptionGenerator);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
