import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MedicalRecordsComponent } from './medical-records.component';

describe('MedicalRecordsComponent', () => {
  let component: MedicalRecordsComponent;
  let fixture: ComponentFixture<MedicalRecordsComponent>;
  let mockRouter = { navigate: jasmine.createSpy('navigate') };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedicalRecordsComponent],
      providers: [
        { provide: Router, useValue: mockRouter }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MedicalRecordsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load mock records on init', () => {
    component.ngOnInit();
    expect(component.records.length).toBeGreaterThan(0);
  });

  it('should sort records by date descending', () => {
    component.ngOnInit();
    const sorted = component.sortedRecords;
    for (let i = 0; i < sorted.length - 1; i++) {
      const currentDate = new Date(sorted[i].date);
      const nextDate = new Date(sorted[i + 1].date);
      expect(currentDate.getTime()).toBeGreaterThanOrEqual(nextDate.getTime());
    }
  });

  it('should format file size correctly', () => {
    expect(component.formatFileSize(1024)).toBe('1 KB');
    expect(component.formatFileSize(2048)).toBe('2 KB');
  });

  it('should return correct CSS class for record type', () => {
    expect(component.getRecordTypeClass('Doctor Visit')).toBe('bg-blue-500');
    expect(component.getRecordTypeClass('Lab Result')).toBe('bg-green-500');
    expect(component.getRecordTypeClass('Prescription')).toBe('bg-purple-500');
  });
});
