import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { RequestLabComponent } from './request-lab.component';

describe('RequestLabComponent', () => {
  let component: RequestLabComponent;
  let fixture: ComponentFixture<RequestLabComponent>;
  let mockRouter = { 
    navigate: jasmine.createSpy('navigate'),
    getCurrentNavigation: jasmine.createSpy('getCurrentNavigation').and.returnValue(null)
  };
  let mockActivatedRoute = {
    queryParams: of({})
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RequestLabComponent],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RequestLabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have laboratories loaded', () => {
    expect(component.laboratories.length).toBeGreaterThan(0);
  });

  it('should validate form submission', () => {
    spyOn(component, 'onLabRequest');
    
    // Try to submit empty form
    component.onSubmit();
    expect(component.errorMessage).toBeTruthy();
    expect(component.onLabRequest).not.toHaveBeenCalled();
  });

  it('should find selected lab', () => {
    component.labId = 'LAB001';
    const selectedLab = component.getSelectedLab();
    expect(selectedLab).toBeTruthy();
    expect(selectedLab?.id).toBe('LAB001');
  });

  it('should clear form', () => {
    component.labId = 'LAB001';
    component.details = 'Test details';
    component.errorMessage = 'Some error';
    
    component.clearForm();
    
    expect(component.labId).toBe('');
    expect(component.errorMessage).toBe('');
  });
});
