import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskBreakdown } from './task-breakdown';

describe('TaskBreakdown', () => {
  let component: TaskBreakdown;
  let fixture: ComponentFixture<TaskBreakdown>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [TaskBreakdown],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskBreakdown);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
