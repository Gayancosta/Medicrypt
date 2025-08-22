import { Routes } from '@angular/router';
import { LandingComponent } from './pages/landing/landing.component';
import { RegistrationsComponent } from './pages/registrations/registrations.component';
import { PatientComponent } from './pages/patient/patient.component';
import { PatientDetailsComponent } from './pages/patient-details/patient-details.component';
import { LaboratoryComponent } from './pages/laboratory/laboratory.component';
import { InsuaranceComponent } from './pages/insuarance/insuarance.component';
import { ResearcherComponent } from './pages/researcher/researcher.component';
import { DoctorComponent } from './pages/doctor/doctor.component';
import { HospitalComponent } from './pages/hospital/hospital.component';
import { LoginComponent } from './pages/login/login.component';
import { HospitalRegistrationComponent } from './pages/registrations/hospital-registration/hospital-registration.component';
import { DoctorRegistrationComponent } from './pages/registrations/doctor-registration/doctor-registration.component';
import { InsuranceRegistrationComponent } from './pages/registrations/insurance-registration/insurance-registration.component';
import { PatientRegistrationComponent } from './pages/registrations/patient-registration/patient-registration.component'; // New import
import { LaboratoryRegistrationComponent } from './pages/registrations/laboratory-registration/laboratory-registration.component';
import { ResearcherRegistrationComponent } from './pages/registrations/researcher-registration/researcher-registration.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { FileViewerComponent } from './pages/file-viewer/file-viewer.component';
import { PatientProfileComponent } from './pages/patient-profile/patient-profile.component';
import { PatientDashboardComponent } from './pages/patient-dashboard/patient-dashboard.component';
import { MedicalRecordsComponent } from './pages/medical-records/medical-records.component';
import { AccessManagementComponent } from './pages/access-management/access-management.component';
import { AppointmentComponent } from './pages/appointment/appointment.component';
import { RequestLabComponent } from './pages/patient-request-lab/request-lab.component';
import { DoctorDashboardComponent } from './pages/doctor-dashboard/doctor-dashboard.component';
import { DoctorAppointmentsComponent } from './pages/doctor-appointments/doctor-appointments.component';
import { DoctorPatientsComponent } from './pages/doctor-patients/doctor-patients.component';
import { DoctorLabTestsComponent } from './pages/doctor-lab-tests/doctor-lab-tests.component';
import { DoctorHospitalsComponent } from './pages/doctor-hospitals/doctor-hospitals.component';
import { HospitalDashboardComponent } from './pages/hospital-dashboard/hospital-dashboard.component';
import { HospitalJobsComponent } from './pages/hospital-jobs/hospital-jobs.component';
import { AppointmentDetailComponent } from './pages/appointment-detail/appointment-detail.component';
import { LabDashboardComponent } from './pages/lab-dashboard/lab-dashboard.component';
import { LabTestManageComponent } from './pages/lab-test-manage/lab-test-manage.component';
import { PatientInsuranceComponent } from './pages/patient-insurance/patient-insurance.component';
import { InsuranceDashboardComponent } from './pages/insurance-dashboard/insurance-dashboard.component';
import { ResearcherDashboardComponent } from './pages/researcher-dashboard/researcher-dashboard.component';
import { DoctorProfileComponent } from './pages/doctor-profile/doctor-profile.component';
import { LabTestsComponent } from './pages/lab-tests/lab-tests.component';
import { LabProfileComponent } from './pages/lab-profile/lab-profile.component';
import { InsuranceRegistrationsComponent } from './pages/insurance-registrations/insurance-registrations.component';
import { InsuranceClaimsComponent } from './pages/insurance-claims/insurance-claims.component';
import { InsuranceProfileComponent } from './pages/insurance-profile/insurance-profile.component';
import { InsuranceCustomersComponent } from './pages/insurance-customers/insurance-customers.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'file-viewer', component: FileViewerComponent },
  { path: 'patient', component: PatientComponent },
  { path: 'patient-dashboard', component: PatientDashboardComponent },
  { path: 'patient/profile', component: PatientProfileComponent },
  { path: 'patient-details', component: PatientDetailsComponent },
  { path: 'patient/appointment', component: AppointmentComponent },
  { path: 'patient/records', component: MedicalRecordsComponent },
  { path: 'patient/access', component: AccessManagementComponent },
  { path: 'patient/lab', component: RequestLabComponent },
  { path: 'patient/insurance', component: PatientInsuranceComponent },

  { path: 'doctor', component: DoctorComponent },
  { path: 'doctor-dashboard', component: DoctorDashboardComponent },
  { path: 'doctor-dashboard', component: DoctorDashboardComponent },
  { path: 'doctor/profile', component: DoctorProfileComponent },
  { path: 'doctor-appointments', component: DoctorAppointmentsComponent },
  {
    path: 'appointment-detail',
    component: AppointmentDetailComponent,
  },

  { path: 'doctor-patients', component: DoctorPatientsComponent },
  { path: 'doctor-hospitals', component: DoctorHospitalsComponent },
  { path: 'doctor-lab-tests', component: DoctorLabTestsComponent },
  // { path: 'doctor-profile', component: DoctorProfileComponent },
  { path: 'hospital', component: HospitalComponent },
  {
    path: 'hospital-dashboard',
    component: HospitalDashboardComponent,
  },
  { path: 'hospital-jobs', component: HospitalJobsComponent },

  { path: 'laboratory', component: LaboratoryComponent },
  { path: 'laboratory-dashboard', component: LabDashboardComponent },
  { path: 'lab-test-manage/:id', component: LabTestManageComponent },
  { path: 'lab-tests', component: LabTestsComponent },
  { path: 'lab-profile', component: LabProfileComponent },

  { path: 'insuarance', component: InsuaranceComponent },
  {
    path: 'insurance-dashboard',
    component: InsuranceDashboardComponent,
  },
  {
    path: 'insurance/registrations',
    component: InsuranceRegistrationsComponent,
  },
  {
    path: 'insurance/claims',
    component: InsuranceClaimsComponent,
  },
  { path: 'insurance/customers', component: InsuranceCustomersComponent }, // New route for insurance customers
  {
    path: 'insurance/profile',
    component: InsuranceProfileComponent,
  },

  { path: 'researcher', component: ResearcherComponent },
  {
    path: 'researcher-dashboard',
    component: ResearcherDashboardComponent,
  },

  { path: 'registrations', component: RegistrationsComponent },
  { path: 'hospital-registration', component: HospitalRegistrationComponent },
  { path: 'doctor-registration', component: DoctorRegistrationComponent },
  {
    path: 'insuarance-registration',
    component: InsuranceRegistrationComponent,
  },
  {
    path: 'laboratory-registration',
    component: LaboratoryRegistrationComponent,
  }, // New route
  { path: 'patient-registration', component: PatientRegistrationComponent }, // New route for patient registration
  {
    path: 'researcher-registration',
    component: ResearcherRegistrationComponent,
  }, // New route for researcher registration
  { path: '**', redirectTo: '' },
];
