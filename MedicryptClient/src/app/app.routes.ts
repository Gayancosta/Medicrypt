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
import { PatientRegistrationComponent } from './pages/registrations/patient-registration/patient-registration.component';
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
import { LabPatientsComponent } from './pages/lab-patients/lab-patients.component';

import { AuthGuard } from './auth.guard';
import { UserRole } from './enums/user-role.enum';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },

  // 🔹 Shared
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },
  {
    path: 'file-viewer',
    component: FileViewerComponent,
    canActivate: [AuthGuard],
  },

  // 🔹 Patient
  {
    path: 'patient',
    component: PatientComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },
  {
    path: 'patient-dashboard',
    component: PatientDashboardComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },
  {
    path: 'patient/profile',
    component: PatientProfileComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },
  {
    path: 'patient-details',
    component: PatientDetailsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient, UserRole.Doctor, UserRole.Laboratory] },
  },
  {
    path: 'patient/appointment',
    component: AppointmentComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },
  {
    path: 'patient/records',
    component: MedicalRecordsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },
  {
    path: 'patient/access',
    component: AccessManagementComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },
  {
    path: 'patient/lab',
    component: RequestLabComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },
  {
    path: 'patient/insurance',
    component: PatientInsuranceComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Patient] },
  },

  // 🔹 Doctor
  {
    path: 'doctor',
    component: DoctorComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor] },
  },
  {
    path: 'doctor-dashboard',
    component: DoctorDashboardComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor] },
  },
  {
    path: 'doctor/profile',
    component: DoctorProfileComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor] },
  },
  {
    path: 'doctor-appointments',
    component: DoctorAppointmentsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor] },
  },
  {
    path: 'appointment-detail',
    component: AppointmentDetailComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor, UserRole.Patient, UserRole.Laboratory] },
  },
  {
    path: 'doctor-patients',
    component: DoctorPatientsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor] },
  },
  {
    path: 'doctor-hospitals',
    component: DoctorHospitalsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor] },
  },
  {
    path: 'doctor-lab-tests',
    component: DoctorLabTestsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Doctor] },
  },

  // 🔹 Hospital
  {
    path: 'hospital',
    component: HospitalComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Hospital] },
  },
  {
    path: 'hospital-dashboard',
    component: HospitalDashboardComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Hospital] },
  },
  {
    path: 'hospital-jobs',
    component: HospitalJobsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Hospital] },
  },

  // 🔹 Laboratory
  {
    path: 'laboratory',
    component: LaboratoryComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Laboratory] },
  },
  {
    path: 'laboratory-dashboard',
    component: LabDashboardComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Laboratory] },
  },
  {
    path: 'lab-test-manage/:id',
    component: LabTestManageComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Laboratory] },
  },
  {
    path: 'lab-tests',
    component: LabTestsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Laboratory] },
  },
  {
    path: 'lab-profile',
    component: LabProfileComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Laboratory] },
  },
  {
    path: 'lab-patients',
    component: LabPatientsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Laboratory] },
  },

  // 🔹 Insurance
  {
    path: 'insuarance',
    component: InsuaranceComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Insurance] },
  },
  {
    path: 'insurance-dashboard',
    component: InsuranceDashboardComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Insurance] },
  },
  {
    path: 'insurance/registrations',
    component: InsuranceRegistrationsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Insurance] },
  },
  {
    path: 'insurance/claims',
    component: InsuranceClaimsComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Insurance] },
  },
  {
    path: 'insurance/customers',
    component: InsuranceCustomersComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Insurance] },
  },
  {
    path: 'insurance/profile',
    component: InsuranceProfileComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Insurance] },
  },

  // 🔹 Researcher
  {
    path: 'researcher',
    component: ResearcherComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Researcher] },
  },
  {
    path: 'researcher-dashboard',
    component: ResearcherDashboardComponent,
    canActivate: [AuthGuard],
    data: { roles: [UserRole.Researcher] },
  },

  // 🔹 Registrations (open)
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
  },
  { path: 'patient-registration', component: PatientRegistrationComponent },
  {
    path: 'researcher-registration',
    component: ResearcherRegistrationComponent,
  },

  // 🔹 Catch-all
  { path: '**', redirectTo: '' },
];
