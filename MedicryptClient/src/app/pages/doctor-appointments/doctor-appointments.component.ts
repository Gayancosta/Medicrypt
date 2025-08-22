import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  selector: 'app-doctor-appointments',
  standalone: true, // if you want standalone
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './doctor-appointments.component.html',
  styleUrls: ['./doctor-appointments.component.scss'],
})
export class DoctorAppointmentsComponent implements OnInit {
  doctor: any = null;
  appointmentRequests: any[] = [];
  pendingRequests: any[] = [];
  acceptedAppointments: any[] = [];
  loading = true;
  error = '';

  constructor(private router: Router, private web3: Web3Service) {}

  async ngOnInit() {
    try {
      await this.web3.ready(); // Ensure web3 is ready
      await this.loadDoctorInfo();
      await this.loadAppointmentRequests();
    } catch (err) {
      this.error = 'Failed to load appointments.';
      console.error(err);
    } finally {
      this.loading = false;
    }
  }

  async loadDoctorInfo() {
    try {
      const address = await this.web3.getDefaultAccount();
      this.doctor = await this.web3.getDoctorByAddress(address);
    } catch (err) {
      console.error('Failed to load doctor info', err);
    }
  }

  async loadAppointmentRequests() {
    this.loading = true;
    this.error = '';
    try {
      const appointments = await this.web3.getAppointmentsForDoctor();

      const now = new Date().getTime();

      // Pending requests (status = 0, not canceled)
      this.pendingRequests = await Promise.all(
        appointments
          .filter((a) => a.status === 0 && !a.isCanceled)
          .map(async (a) => ({
            ...a,
            patientName: await this.web3.getUserName(a.patient),
          }))
      );

      // Accepted appointments (status = 1, not canceled) and **future only**
      this.acceptedAppointments = (
        await Promise.all(
          appointments
            .filter((a) => a.status === 1 && !a.isCanceled)
            .map(async (a) => ({
              ...a,
              patientName: await this.web3.getUserName(a.patient),
            }))
        )
      )
        .filter((a) => {
          const apptTime = new Date(`${a.date}T${a.time}`).getTime();
          return apptTime >= now; // Only future appointments
        })
        .sort((a, b) => {
          const dateTimeA = new Date(`${a.date}T${a.time}`);
          const dateTimeB = new Date(`${b.date}T${b.time}`);
          return dateTimeA.getTime() - dateTimeB.getTime();
        });
    } catch (err) {
      console.error('Failed to load appointment requests', err);
      this.error = 'Failed to load appointment requests.';
    } finally {
      this.loading = false;
    }
  }

  formatDateTime(date: string, time: string) {
    return new Date(`${date}T${time}`).toLocaleString();
  }

  async respondToAppointment(appointmentId: string, accepted: boolean) {
    try {
      await this.web3.respondToAppointment(appointmentId, accepted);
      alert(`Appointment ${accepted ? 'accepted' : 'declined'}`);
      await this.loadAppointmentRequests(); // Refresh list
    } catch (err) {
      console.error('Failed to respond to appointment:', err);
      alert('Failed to respond to appointment. Please try again.');
    }
  }

  goToAppointmentPage(appt: any) {
    this.router.navigate(['/appointment-detail'], {
      state: { appointment: appt },
    });
  }
}
