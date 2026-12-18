import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TeamsMembers } from './teams-members';

describe('TeamsMembers', () => {
  let component: TeamsMembers;
  let fixture: ComponentFixture<TeamsMembers>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [TeamsMembers],
    }).compileComponents();

    fixture = TestBed.createComponent(TeamsMembers);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
