import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service'; // Adjust path as needed

interface EmergencyContact {
  name: string;
  phone: string;
  relationship?: string;
}

interface Insurance {
  provider: string;
  email: string;
  plan?: string;
  phone?: string;
  effectiveDate?: string;
}

interface PatientProfile {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  dob: string;
  bloodGroup: string;
  height: string;
  weight: string;
  email: string;
  phone: string;
  patientAddress: string;
  emergencyContact: EmergencyContact;
  insurance?: Insurance;
  gender: string;
  medicalConditions?: string[];
  allergies?: string[];
}

@Component({
  selector: 'app-patient-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './patient-profile.component.html',
  styleUrls: ['./patient-profile.component.scss'],
})
export class PatientProfileComponent implements OnInit {
  patient: PatientProfile | null = null;
  originalPatient: PatientProfile | null = null;
  isEditing = false;
  loading = false;
  saveSuccess = false;
  patientAddress: string = '';

  constructor(
    private route: ActivatedRoute,
    private web3Service: Web3Service,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadPatientProfile();
    await this.loadEmergencyContact();
    await this.loadInsuranceInfo();
  }

  async loadPatientProfile() {
    this.loading = true;

    try {
      await this.web3Service.ready();
      this.patientAddress = await this.web3Service.getDefaultAccount();
      console.log('Patient address:', this.patientAddress);
      if (!this.patientAddress) {
        console.error('No Ethereum account found.');
        this.loading = false;
        return;
      }

      this.patient = await this.web3Service.getPatientByAddress(
        this.patientAddress
      );
      if (this.patient) {
        this.patient.name =
          `${this.patient.firstName} ${this.patient.lastName}`.trim();
        this.patient.id = this.patientAddress || '';
      }
      this.originalPatient = { ...(this.patient as PatientProfile) };

      console.log('Patient loaded:', this.patient);
    } catch (err: any) {
      console.error('Failed to load patient:', err);
    } finally {
      this.loading = false;
    }
  }

  async loadInsuranceInfo() {
    if (!this.patientAddress || !this.patient) return;

    try {
      const insuranceRaw = await this.web3Service.getPatientInsurance(
        this.patientAddress
      );
      console.log('Raw insurance data:', insuranceRaw);
      const insuranceInfo = await this.web3Service.getInsuranceByAddress(
        insuranceRaw.insuranceCompanyAddr
      );

      console.log('Insurance info from blockchain:', insuranceInfo);

      if (insuranceRaw && insuranceInfo) {
        this.patient.insurance = {
          provider: insuranceInfo.insuranceName || '',
          email: insuranceInfo.email || '',
          plan: insuranceRaw.planName || '',
          phone: insuranceInfo.phone || '',
          effectiveDate: insuranceRaw.effectiveDate || '',
        };

        this.originalPatient = { ...this.patient };
        console.log('Insurance info loaded:', this.patient.insurance);
      }
    } catch (err) {
      console.error('Failed to load insurance info:', err);
    }
  }

  async loadEmergencyContact() {
    if (!this.patientAddress || !this.patient) return;

    try {
      const contact = await this.web3Service.getEmergencyContact(
        this.patientAddress
      );

      if (contact) {
        this.patient.emergencyContact = {
          name: contact.name,
          phone: contact.phone,
          relationship: contact.relationship,
        };
        this.originalPatient = { ...this.patient };
        console.log('Emergency contact loaded:', this.patient.emergencyContact);
      }
    } catch (error) {
      console.error('Failed to load emergency contact:', error);
    }
  }

  async saveProfileChanges() {
    if (!this.patient || !this.patientAddress) return;

    this.loading = true;

    try {
      // Split full name into firstName and lastName
      const fullName = this.patient.name?.trim() || '';
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      await this.web3Service.updatePatientProfile(
        firstName,
        lastName,
        this.patient.gender,
        this.patient.dob,
        this.patient.bloodGroup,
        parseInt(this.patient.weight),
        parseInt(this.patient.height),
        this.patient.patientAddress,
        this.patient.phone,
        this.patient.email
      );
      this.originalPatient = { ...this.patient };
      this.showSaveSuccess();
      this.isEditing = false;
      console.log('Profile updated on blockchain:', this.patient);
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      this.loading = false;
    }
  }

  toggleEdit() {
    this.isEditing = !this.isEditing;
    if (!this.isEditing && this.originalPatient) {
      this.patient = { ...this.originalPatient };
    }
  }

  cancelEdit() {
    if (this.originalPatient) {
      this.patient = { ...this.originalPatient };
    }
    this.isEditing = false;
  }

  handleSave() {
    if (!this.patient) return;

    this.loading = true;
    setTimeout(() => {
      this.originalPatient = { ...this.patient! };
      this.isEditing = false;
      this.loading = false;
      this.showSaveSuccess();
      console.log('Updated profile:', this.patient);
    }, 1000);
  }

  handleInputChange(value: string, field: string, section?: string) {
    if (!this.patient) return;

    if (section) {
      const currentSection = this.patient[
        section as keyof PatientProfile
      ] as any;
      this.patient = {
        ...this.patient,
        [section]: {
          ...currentSection,
          [field]: value,
        },
      };
    } else {
      this.patient = {
        ...this.patient,
        [field]: value,
      };
    }
  }

  showSaveSuccess() {
    this.saveSuccess = true;
    setTimeout(() => {
      this.saveSuccess = false;
    }, 3000);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  }

  calculateAge(dob: string): number {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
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

  async saveEmergencyContact() {
    if (!this.patient) return;

    const contact = this.patient.emergencyContact;
    if (!contact?.name || !contact.phone || !contact.relationship) {
      alert('Please fill in all emergency contact fields.');
      return;
    }

    const contactPayload = {
      name: contact.name.trim(),
      phone: contact.phone.trim(),
      relationship: contact.relationship.trim(),
    };

    this.loading = true;
    try {
      await this.web3Service.addEmergencyContact(contactPayload);
      this.originalPatient = { ...this.patient };
      this.showSaveSuccess();
      console.log('Emergency contact saved:', contactPayload);
    } catch (err) {
      console.error('Error saving emergency contact:', err);
    } finally {
      this.loading = false;
    }
  }

  goBack() {
    this.router.navigate(['/patient-dashboard']);
  }
}
