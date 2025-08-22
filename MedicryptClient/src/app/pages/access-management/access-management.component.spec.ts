import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AccessManagementComponent } from './access-management.component';

describe('AccessManagementComponent', () => {
  let component: AccessManagementComponent;
  let fixture: ComponentFixture<AccessManagementComponent>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [AccessManagementComponent],
      providers: [
        { provide: Router, useValue: routerSpy }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AccessManagementComponent);
    component = fixture.componentInstance;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load access list on init', () => {
    expect(component.accessList.length).toBeGreaterThan(0);
  });

  it('should format date correctly', () => {
    const testDate = new Date('2025-07-01T10:30:00Z');
    const formatted = component.formatDateTime(testDate);
    expect(formatted).toContain('2025');
    expect(formatted).toContain('July');
  });

  it('should navigate back to dashboard', () => {
    component.goBack();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/patient-dashboard']);
  });

  it('should revoke access when confirmed', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(component, 'showSuccessMessage');
    
    const initialCount = component.accessList.length;
    const firstAccessId = component.accessList[0].id;
    
    component.onRevokeAccess(firstAccessId);
    
    expect(component.accessList.length).toBe(initialCount - 1);
    expect(component.showSuccessMessage).toHaveBeenCalled();
  });

  it('should not revoke access when cancelled', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    
    const initialCount = component.accessList.length;
    const firstAccessId = component.accessList[0].id;
    
    component.onRevokeAccess(firstAccessId);
    
    expect(component.accessList.length).toBe(initialCount);
  });
});
