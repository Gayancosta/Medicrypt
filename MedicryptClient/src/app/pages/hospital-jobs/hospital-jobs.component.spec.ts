import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HospitalJobsComponent } from './hospital-jobs.component';

describe('HospitalJobsComponent', () => {
  let component: HospitalJobsComponent;
  let fixture: ComponentFixture<HospitalJobsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HospitalJobsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HospitalJobsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
