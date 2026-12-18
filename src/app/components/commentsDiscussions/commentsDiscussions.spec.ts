import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommentsDiscussions } from './commentsDiscussions';

describe('CommentsDiscussions', () => {
  let component: CommentsDiscussions;
  let fixture: ComponentFixture<CommentsDiscussions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CommentsDiscussions],
    }).compileComponents();

    fixture = TestBed.createComponent(CommentsDiscussions);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
