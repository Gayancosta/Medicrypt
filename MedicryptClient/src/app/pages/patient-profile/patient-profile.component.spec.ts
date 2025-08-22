import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { PatientProfileComponent } from './patient-profile.component';

describe('PatientProfileComponent', () => {
  let component: PatientProfileComponent;
  let fixture: ComponentFixture<PatientProfileComponent>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [PatientProfileComponent],
      providers: [
        { provide: Router, useValue: routerSpy }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PatientProfileComponent);
    component = fixture.componentInstance;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load patient profile on init', (done) => {
    component.ngOnInit();
    
    setTimeout(() => {
      expect(component.patient).toBeTruthy();
      expect(component.originalPatient).toBeTruthy();
      expect(component.loading).toBeFalse();
      done();
    }, 600);
  });

  it('should toggle edit mode', () => {
    component.patient = component.mockPatient;
    component.isEditing = false;
    
    component.toggleEdit();
    expect(component.isEditing).toBeTrue();
  });

  it('should cancel edit and restore original data', () => {
    component.patient = { ...component.mockPatient };
    component.originalPatient = { ...component.mockPatient };
    component.patient.name = 'Changed Name';
    component.isEditing = true;
    
    component.cancelEdit();
    
    expect(component.isEditing).toBeFalse();
    expect(component.patient.name).toBe(component.mockPatient.name);
  });

  it('should handle input changes for regular fields', () => {
    component.patient = { ...component.mockPatient };
    
    component.handleInputChange('new@email.com', 'email');
    
    expect(component.patient.email).toBe('new@email.com');
  });

  it('should handle input changes for nested fields', () => {
    component.patient = { ...component.mockPatient };
    
    component.handleInputChange('New Contact', 'name', 'emergencyContact');
    
    expect(component.patient.emergencyContact.name).toBe('New Contact');
  });

  it('should calculate age correctly', () => {
    const age = component.calculateAge('1990-05-15');
    const currentYear = new Date().getFullYear();
    const expectedAge = currentYear - 1990;
    
    expect(age).toBeCloseTo(expectedAge, 0);
  });

  it('should get initials correctly', () => {
    const initials = component.getInitials('John Michael Doe');
    expect(initials).toBe('JMD');
  });

  it('should navigate back to dashboard', () => {
    component.goBack();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/patient-dashboard']);
  });

  it('should format date correctly', () => {
    const formatted = component.formatDate('1990-05-15');
    expect(formatted).toContain('1990');
    expect(formatted).toContain('May');
    expect(formatted).toContain('15');
  });
});
