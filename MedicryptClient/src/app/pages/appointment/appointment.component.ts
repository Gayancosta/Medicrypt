import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Web3Service } from '../../web3/web3.service'; // adjust path if needed

@Component({
  standalone: true,
  selector: 'app-appointment',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './appointment.component.html',
  styleUrls: ['./appointment.component.scss'],
})
export class AppointmentComponent implements OnInit {
  appointment = {
    doctor: '',
    hospital: '',
    date: '',
    time: '',
    reason: '',
  };

  doctors: any[] = [];
  appointments: any[] = [];
  doctorHospitals: any[] = [];

  constructor(private router: Router, private web3: Web3Service) {}

  async ngOnInit(): Promise<void> {
    await this.loadDoctors();
    await this.loadAppointments();
  }

  goBack() {
    this.router.navigate(['/patient-dashboard']);
  }

  async loadDoctors() {
    try {
      this.doctors = await this.web3.getAllDoctors();
    } catch (err) {
      console.error('Failed to load doctors', err);
    }
  }

  async loadAppointments() {
    try {
      const patient = await this.web3.getDefaultAccount();
      const appointments = await this.web3.getAppointmentsByPatient(patient);

      // Fetch hospital details for each appointment
      const appointmentsWithHospital = await Promise.all(
        appointments.map(async (appt) => {
          const hospital = await this.getHospitalByAddress(appt.hospital);
          return { ...appt, hospital };
        })
      );

      this.appointments = appointmentsWithHospital;
    } catch (err) {
      console.error('Failed to load appointments', err);
    }
  }

  async onDoctorChange() {
    this.appointment.hospital = '';
    if (!this.appointment.doctor) {
      this.doctorHospitals = [];
      return;
    }

    try {
      const hospitalAddresses = await this.web3.getApprovedHospitalsForDoctor(
        this.appointment.doctor
      );

      const hospitalsWithDetails = await Promise.all(
        hospitalAddresses.map(async (address: string) => {
          const details = await this.web3.getHospitalByAddress(address);
          return {
            ...details,
            address,
          };
        })
      );

      this.doctorHospitals = hospitalsWithDetails;

      console.log('Loaded hospitals for doctor:', this.doctorHospitals);
    } catch (err) {
      console.error('Failed to load hospitals for doctor:', err);
      this.doctorHospitals = [];
    }
  }

  async bookAppointment() {
    const { doctor, hospital, date, time, reason } = this.appointment;

    if (!doctor || !hospital || !date || !time) {
      alert('Please fill out all required fields.');
      return;
    }

    const selectedDateTime = new Date(`${date}T${time}`);
    const now = new Date();

    if (isNaN(selectedDateTime.getTime()) || selectedDateTime <= now) {
      alert('Please select a valid future date and time.');
      return;
    }

    try {
      console.log(hospital);
      await this.web3.createAppointment(
        doctor,
        hospital,
        date,
        time,
        reason || ''
      );
      alert('Appointment booked successfully!');
      this.resetForm();
      await this.loadAppointments();
    } catch (err) {
      console.error('Booking failed:', err);
      alert('Booking failed.');
    }
  }

  getDoctorByAddress(address: string) {
    return this.doctors.find(
      (doc) => doc.address.toLowerCase() === address.toLowerCase()
    );
  }

  async getHospitalByAddress(address: string): Promise<any> {
    try {
      const hospitalDetails = await this.web3.getHospitalByAddress(address);
      return { ...hospitalDetails, address };
    } catch (error) {
      console.error('Failed to fetch hospital details:', error);
      return null;
    }
  }

  async cancelAppointment(appointmentId: string) {
    try {
      const confirmed = confirm(
        'Are you sure you want to cancel this appointment?'
      );
      if (!confirmed) return;

      console.log('Canceling appointment:', appointmentId);

      await this.web3.cancelAppointment(appointmentId);

      alert('Appointment canceled successfully.');

      await this.loadAppointments();
    } catch (err) {
      console.error('Error canceling appointment:', err);
      alert('Failed to cancel appointment. Please try again.');
    }
  }

  resetForm() {
    this.appointment = {
      doctor: '',
      hospital: '',
      date: '',
      time: '',
      reason: '',
    };
    this.doctorHospitals = [];
  }

  isUpcoming(dateStr: string, timeStr: string, isCanceled: boolean): boolean {
    if (isCanceled) return false;
    const dateTime = new Date(`${dateStr}T${timeStr}`);
    return dateTime > new Date();
  }

  getUpcomingAppointments(): any[] {
    const now = new Date();
    return this.appointments.filter((appt) => {
      const apptDate = new Date(`${appt.date}T${appt.time}`);
      return !appt.isCanceled && apptDate > now;
    });
  }

  getPastAppointments(): any[] {
    const now = new Date();
    return this.appointments.filter((appt) => {
      const apptDate = new Date(`${appt.date}T${appt.time}`);
      return apptDate <= now;
    });
  }
}
