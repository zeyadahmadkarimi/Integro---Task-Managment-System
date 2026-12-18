import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AllProjects } from './allProjects';

describe('AllProjects', () => {
  let component: AllProjects;
  let fixture: ComponentFixture<AllProjects>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AllProjects],
    }).compileComponents();

    fixture = TestBed.createComponent(AllProjects);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
