import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DoctorHospitalsComponent } from './doctor-hospitals.component';

describe('DoctorHospitalsComponent', () => {
  let component: DoctorHospitalsComponent;
  let fixture: ComponentFixture<DoctorHospitalsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorHospitalsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DoctorHospitalsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
