import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabPatientsComponent } from './lab-patients.component';

describe('LabPatientsComponent', () => {
  let component: LabPatientsComponent;
  let fixture: ComponentFixture<LabPatientsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabPatientsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LabPatientsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
