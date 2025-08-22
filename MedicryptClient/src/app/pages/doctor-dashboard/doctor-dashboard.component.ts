import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  standalone: true,
  selector: 'app-doctor-dashboard',
  imports: [CommonModule, RouterModule],
  templateUrl: './doctor-dashboard.component.html',
  styleUrls: ['./doctor-dashboard.component.scss'],
})
export class DoctorDashboardComponent implements OnInit {
  doctor: any = null;

  accessRequests: any[] = [];
  appointmentRequests: any[] = [];
  labResults: any[] = [];

  upcomingAppointments: any[] = [];
  totalPatients = 0;

  constructor(private router: Router, private web3: Web3Service) {}

  async ngOnInit() {
    await this.web3.ready();
    await this.loadDoctorInfo();
    await this.loadAccessRequests();
    await this.loadLabResults();
    await this.loadUpcomingAppointments();
    await this.loadPatientCount();
  }

  goBack() {
    this.router.navigate(['/']);
  }

  async loadDoctorInfo() {
    try {
      const address = await this.web3.getDefaultAccount();
      this.doctor = await this.web3.getDoctorByAddress(address);
      console.log('Doctor info loaded:', this.doctor);
    } catch (err) {
      console.error('Failed to load doctor info', err);
    }
  }

  async loadAccessRequests() {
    try {
      const address = await this.web3.getDefaultAccount();
      this.accessRequests = await this.web3.getAccessRequests(address);
    } catch (err) {
      console.error('Failed to load access requests', err);
    }
  }

  async loadLabResults() {
    try {
      this.labResults = await this.web3.getLabResultsForDoctor();
    } catch (err) {
      console.error('Failed to load lab results', err);
    }
  }

  async loadUpcomingAppointments() {
    try {
      const appointments = await this.web3.getAppointmentsForDoctor();

      const now = new Date();

      this.upcomingAppointments = await Promise.all(
        appointments
          .filter((appt) => {
            if (appt.isCanceled) return false;

            const apptDateTime = new Date(`${appt.date} ${appt.time}`);
            return apptDateTime > now; // ✅ Only keep future appointments
          })
          .sort((a, b) => {
            const dateTimeA = new Date(`${a.date} ${a.time}`);
            const dateTimeB = new Date(`${b.date} ${b.time}`);
            return dateTimeA.getTime() - dateTimeB.getTime();
          })
          .map(async (appt) => ({
            ...appt,
            patientName: await this.web3.getUserName(appt.patient),
          }))
      );
    } catch (err) {
      console.error('Failed to load upcoming appointments', err);
    }
  }

  async loadPatientCount() {
    try {
      const doctorAddress = await this.web3.getDefaultAccount();
      const patients = await this.web3.getPatientsByDoctor(doctorAddress);
      this.totalPatients = patients.length;
    } catch (err) {
      console.error('Failed to load patient count', err);
      this.totalPatients = 0;
    }
  }

  formatDateTime(date: string, time: string) {
    return new Date(`${date}T${time}`).toLocaleString();
  }

  respondToAccessRequest(requestId: string, approved: boolean) {
    // TODO: call web3 method to approve/deny access request
    alert(`${approved ? 'Approved' : 'Denied'} access request ${requestId}`);
  }

  respondToAppointment(appointmentId: string, accepted: boolean) {
    // TODO: call web3 method to accept/decline appointment
    alert(`${accepted ? 'Accepted' : 'Declined'} appointment ${appointmentId}`);
  }

  viewLabResult(labResultId: string) {
    // TODO: navigate to lab result viewer or fetch details
    alert(`View lab result ${labResultId}`);
  }

  onNavigate(route: string) {
    // Map routes as needed
    const routesMap: Record<string, string> = {
      APPOINTMENTS: '/doctor-appointments',
      PATIENTS: '/doctor-patients',
      HOSPITALS: '/doctor-hospitals',
      LAB_TESTS: '/doctor-lab-tests',
      PROFILE: '/doctor/profile',
      MAIN_DASHBOARD: '/main-dashboard',
    };
    this.router.navigate([routesMap[route] || '/']);
  }
}
