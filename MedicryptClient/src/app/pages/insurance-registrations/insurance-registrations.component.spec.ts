import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InsuranceRegistrationsComponent } from './insurance-registrations.component';

describe('InsuranceRegistrationsComponent', () => {
  let component: InsuranceRegistrationsComponent;
  let fixture: ComponentFixture<InsuranceRegistrationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InsuranceRegistrationsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InsuranceRegistrationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
