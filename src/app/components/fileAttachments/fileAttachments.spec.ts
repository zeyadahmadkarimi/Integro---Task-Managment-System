import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FileAttachments } from './fileAttachments';

describe('FileAttachments', () => {
  let component: FileAttachments;
  let fixture: ComponentFixture<FileAttachments>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FileAttachments],
    }).compileComponents();

    fixture = TestBed.createComponent(FileAttachments);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
