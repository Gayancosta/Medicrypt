import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// --- Interface Definitions ---
interface UserProfile {
  id: string;
  name: string;
  role: 'PATIENT' | 'DOCTOR' | 'HOSPITAL' | 'LABORATORY' | 'INSURANCE';
  specialty?: string;
  [key: string]: any;
}

interface AppointmentData {
  patientId: string;
  doctorId: string;
  date: string;
  reason: string;
}

@Component({
  selector: 'app-book-appointment-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './book-appointment-form.component.html',
  styleUrls: ['./book-appointment-form.component.css'],
})
export class BookAppointmentFormComponent implements OnInit {
  @Output() appointmentBooked = new EventEmitter<AppointmentData>();

  userProfile: UserProfile | null = null;
  doctors: UserProfile[] = [];
  selectedDoctorId: string = '';
  appointmentDate: string = '';
  appointmentReason: string = '';

  constructor() {}

  ngOnInit(): void {
    // Simulate fetching user profile and doctors from a service
    this.userProfile = {
      id: 'patient123',
      name: 'John Doe',
      role: 'PATIENT',
    };

    this.doctors = [
      {
        id: 'doctor1',
        name: 'Dr. Smith',
        role: 'DOCTOR',
        specialty: 'Cardiology',
      },
      {
        id: 'doctor2',
        name: 'Dr. Jones',
        role: 'DOCTOR',
        specialty: 'Neurology',
      },
    ];
  }

  bookAppointment(): void {
    if (
      this.selectedDoctorId &&
      this.appointmentDate &&
      this.appointmentReason
    ) {
      const appointmentData: AppointmentData = {
        patientId: this.userProfile?.id || '',
        doctorId: this.selectedDoctorId,
        date: this.appointmentDate,
        reason: this.appointmentReason,
      };
      this.appointmentBooked.emit(appointmentData);
      // Reset form fields
      this.selectedDoctorId = '';
      this.appointmentDate = '';
      this.appointmentReason = '';
    } else {
      alert('Please fill in all fields.');
    }
  }
}
