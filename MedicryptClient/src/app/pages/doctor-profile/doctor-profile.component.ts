import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

interface DoctorProfile {
  firstName: string;
  lastName: string;
  name: string;
  title: string;
  specialization: string;
  hospitalName: string;
  registrationNumber: string;
  nic: string;
  gender: string;
  email: string;
  phone: string;
  addressInfo: string;
}

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctor-profile.component.html',
  styleUrls: ['./doctor-profile.component.scss'],
})
export class DoctorProfileComponent implements OnInit {
  doctor: DoctorProfile | null = null;
  originalDoctor: DoctorProfile | null = null;
  isEditing = false;
  loading = false;
  saveSuccess = false;
  doctorAddress: string = '';

  constructor(private web3Service: Web3Service, private router: Router) {}

  async ngOnInit() {
    await this.loadDoctorProfile();
  }

  async loadDoctorProfile() {
    this.loading = true;
    try {
      await this.web3Service.ready();
      this.doctorAddress = await this.web3Service.getDefaultAccount();
      if (!this.doctorAddress) {
        console.error('No Ethereum account found.');
        this.loading = false;
        return;
      }

      const doctorData = await this.web3Service.getDoctorByAddress(
        this.doctorAddress
      );
      if (doctorData) {
        this.doctor = {
          ...doctorData,
          name: `${doctorData.firstName} ${doctorData.lastName}`.trim(),
        };
        this.originalDoctor = {
          firstName: doctorData.firstName ?? '',
          lastName: doctorData.lastName ?? '',
          name: `${doctorData.firstName ?? ''} ${
            doctorData.lastName ?? ''
          }`.trim(),
          title: doctorData.title ?? '',
          specialization: doctorData.specialization ?? '',
          hospitalName: doctorData.hospitalName ?? '',
          registrationNumber: doctorData.registrationNumber ?? '',
          nic: doctorData.nic ?? '',
          gender: doctorData.gender ?? '',
          email: doctorData.email ?? '',
          phone: doctorData.phone ?? '',
          addressInfo: doctorData.addressInfo ?? '',
        };
        console.log('Doctor loaded:', this.doctor);
      }
    } catch (err) {
      console.error('Failed to load doctor:', err);
    } finally {
      this.loading = false;
    }
  }

  async saveProfileChanges() {
    if (!this.doctor || !this.doctorAddress) return;

    this.loading = true;
    try {
      const fullName = this.doctor.name.trim();
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      await this.web3Service.updateDoctorProfile(
        firstName,
        lastName,
        this.doctor.title,
        this.doctor.gender,
        this.doctor.nic,
        this.doctor.registrationNumber,
        this.doctor.specialization,
        this.doctor.hospitalName,
        this.doctor.email,
        this.doctor.phone,
        this.doctor.addressInfo
      );

      this.originalDoctor = { ...this.doctor };
      this.showSaveSuccess();
      this.isEditing = false;
      console.log('Doctor updated on blockchain:', this.doctor);
    } catch (err) {
      console.error('Failed to save doctor profile:', err);
    } finally {
      this.loading = false;
    }
  }

  toggleEdit() {
    this.isEditing = !this.isEditing;
    if (!this.isEditing && this.originalDoctor) {
      this.doctor = { ...this.originalDoctor };
    }
  }

  cancelEdit() {
    if (this.originalDoctor) {
      this.doctor = { ...this.originalDoctor };
    }
    this.isEditing = false;
  }

  handleInputChange(value: string, field: string) {
    if (!this.doctor) return;
    this.doctor = {
      ...this.doctor,
      [field]: value,
    };
  }

  showSaveSuccess() {
    this.saveSuccess = true;
    setTimeout(() => {
      this.saveSuccess = false;
    }, 3000);
  }

  getInitials(
    name?: string,
    fallback?: { firstName?: string; lastName?: string }
  ): string {
    if (!name && fallback) {
      name = `${fallback.firstName || ''} ${fallback.lastName || ''}`.trim();
    }
    if (!name) return 'NA';
    return name
      .split(' ')
      .map((n) => n.charAt(0))
      .join('')
      .toUpperCase();
  }

  goBack() {
    this.router.navigate(['/doctor-dashboard']);
  }
}
