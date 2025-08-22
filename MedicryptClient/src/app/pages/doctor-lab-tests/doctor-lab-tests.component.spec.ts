import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DoctorLabTestsComponent } from './doctor-lab-tests.component';

describe('DoctorLabTestsComponent', () => {
  let component: DoctorLabTestsComponent;
  let fixture: ComponentFixture<DoctorLabTestsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorLabTestsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DoctorLabTestsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
