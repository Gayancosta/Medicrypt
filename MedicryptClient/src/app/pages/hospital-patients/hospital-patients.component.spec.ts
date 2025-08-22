import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HospitalPatientsComponent } from './hospital-patients.component';

describe('HospitalPatientsComponent', () => {
  let component: HospitalPatientsComponent;
  let fixture: ComponentFixture<HospitalPatientsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HospitalPatientsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HospitalPatientsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
