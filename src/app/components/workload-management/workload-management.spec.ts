import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WorkloadManagement } from './workload-management';

describe('WorkloadManagement', () => {
  let component: WorkloadManagement;
  let fixture: ComponentFixture<WorkloadManagement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [WorkloadManagement],
    }).compileComponents();

    fixture = TestBed.createComponent(WorkloadManagement);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
