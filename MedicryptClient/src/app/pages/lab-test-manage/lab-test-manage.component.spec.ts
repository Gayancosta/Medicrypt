import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LabTestManageComponent } from './lab-test-manage.component';

describe('LabTestManageComponent', () => {
  let component: LabTestManageComponent;
  let fixture: ComponentFixture<LabTestManageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabTestManageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LabTestManageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
