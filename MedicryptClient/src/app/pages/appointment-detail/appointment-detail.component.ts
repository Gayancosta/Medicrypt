import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Web3Service } from '../../web3/web3.service';

@Component({
  selector: 'app-appointment-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './appointment-detail.component.html',
  styleUrls: ['./appointment-detail.component.scss'],
})
export class AppointmentDetailComponent implements OnInit {
  appointment: any;
  diagnosis = '';
  medications = '';
  prescription = ''; // notes
  shareAnonymously = true;

  labRecommendation = '';
  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

  constructor(private router: Router, private web3Service: Web3Service) {}

  ngOnInit(): void {
    const state = history.state;
    if (state?.appointment) {
      this.appointment = state.appointment;
    } else {
      this.router.navigate(['/doctor-dashboard']);
    }
  }

  async issuePrescription() {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.appointment?.patient) {
      this.errorMessage = 'Missing patient address in appointment.';
      return;
    }
    if (!this.diagnosis.trim()) {
      this.errorMessage = 'Diagnosis cannot be empty.';
      return;
    }
    if (!this.medications.trim()) {
      this.errorMessage = 'Medications cannot be empty.';
      return;
    }

    try {
      this.isSubmitting = true;

      await this.web3Service.issuePrescription(
        this.appointment.patient, // address
        this.diagnosis.trim(),
        this.medications.trim(),
        this.prescription.trim(), // notes
        this.shareAnonymously
      );

      this.successMessage = 'Prescription issued successfully!';
      // Clear fields after success
      this.prescription = '';
      // Keep diagnosis/meds if you want quick re-use; here we reset:
      this.diagnosis = '';
      this.medications = '';
      this.shareAnonymously = true;
    } catch (err: any) {
      console.error(err);
      this.errorMessage = err?.message || 'Failed to issue prescription.';
    } finally {
      this.isSubmitting = false;
    }
  }

  async recommendLabTest() {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.labRecommendation.trim()) {
      this.errorMessage = 'Please enter lab test details.';
      return;
    }

    try {
      this.isSubmitting = true;
      const patientAddress = this.appointment.patient;
      await this.web3Service.recommendLabTest(
        patientAddress,
        this.labRecommendation.trim()
      );

      this.successMessage = 'Lab test recommended successfully.';
      this.labRecommendation = '';
    } catch (err: any) {
      console.error(err);
      this.errorMessage = err?.message || 'Failed to recommend lab test.';
    } finally {
      this.isSubmitting = false;
    }
  }

  goBack() {
    this.router.navigate(['/doctor-dashboard']);
  }
}
