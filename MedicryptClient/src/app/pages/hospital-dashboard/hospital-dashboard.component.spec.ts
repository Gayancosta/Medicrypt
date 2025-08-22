import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HospitalDashboardComponent } from './hospital-dashboard.component';

describe('HospitalDashboardComponent', () => {
  let component: HospitalDashboardComponent;
  let fixture: ComponentFixture<HospitalDashboardComponent>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [HospitalDashboardComponent],
      providers: [
        { provide: Router, useValue: routerSpy }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HospitalDashboardComponent);
    component = fixture.componentInstance;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load mock users on init', () => {
    component.ngOnInit();
    expect(Object.keys(component.users).length).toBeGreaterThan(0);
  });

  it('should set active tab correctly', () => {
    component.setActiveTab('DOCTORS');
    expect(component.activeTab).toBe('DOCTORS');
    expect(component.currentRole).toBe('DOCTOR');
  });

  it('should filter users by role', () => {
    component.setActiveTab('PATIENTS');
    const filtered = component.filteredUsers;
    expect(filtered.every(([id, user]) => user.role === 'PATIENT')).toBeTruthy();
  });

  it('should filter users by search term', () => {
    component.searchTerm = 'John';
    const filtered = component.filteredUsers;
    expect(filtered.every(([id, user]) => 
      user.name.toLowerCase().includes('john') ||
      user.id.toLowerCase().includes('john') ||
      (user.email && user.email.toLowerCase().includes('john'))
    )).toBeTruthy();
  });

  it('should open and close modal', () => {
    component.openModal();
    expect(component.showModal).toBeTruthy();

    component.closeModal();
    expect(component.showModal).toBeFalsy();
  });

  it('should get correct role fields for different roles', () => {
    component.setActiveTab('PATIENTS');
    const patientFields = component.roleFields;
    expect(patientFields.some(field => field.name === 'dob')).toBeTruthy();

    component.setActiveTab('DOCTORS');
    const doctorFields = component.roleFields;
    expect(doctorFields.some(field => field.name === 'specialty')).toBeTruthy();

    component.setActiveTab('LABS');
    const labFields = component.roleFields;
    expect(labFields.some(field => field.name === 'address')).toBeTruthy();
  });

  it('should count users by role correctly', () => {
    const patientCount = component.getUserCount('PATIENT');
    const doctorCount = component.getUserCount('DOCTOR');
    const labCount = component.getUserCount('LABORATORY');

    expect(patientCount).toBeGreaterThan(0);
    expect(doctorCount).toBeGreaterThan(0);
    expect(labCount).toBeGreaterThan(0);
  });

  it('should handle form field changes', () => {
    component.onFormFieldChange('Test Name', 'name');
    expect(component.newUserForm['name']).toBe('Test Name');
  });

  it('should format role correctly', () => {
    expect(component.formatRole('PATIENT')).toBe('Patient');
    expect(component.formatRole('DOCTOR')).toBe('Doctor');
    expect(component.formatRole('LABORATORY')).toBe('Laboratory');
  });

  it('should navigate back to hospital search', () => {
    component.goBack();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/hospital']);
  });

  it('should add new user when form is submitted', () => {
    component.setActiveTab('PATIENTS');
    component.newUserForm = {
      name: 'Test Patient',
      email: 'test@email.com',
      contact: '123-456-7890',
      dob: '1990-01-01'
    };

    const initialCount = Object.keys(component.users).length;
    component.handleSubmit();
    
    expect(Object.keys(component.users).length).toBe(initialCount + 1);
    expect(component.showModal).toBeFalsy();
  });
});
