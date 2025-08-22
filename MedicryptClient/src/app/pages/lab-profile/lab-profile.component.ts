import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

interface LabProfile {
  labName: string;
  title: string;
  firstName: string;
  lastName: string;
  branch: string;
  referredHospital: string;
  registrationNumber: string;
  email: string;
  phone: string;
  addressInfo: string;
  website: string;
  photo: string;
  name: string;
}

@Component({
  selector: 'app-lab-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lab-profile.component.html',
  styleUrls: ['./lab-profile.component.scss'],
})
export class LabProfileComponent implements OnInit {
  lab: LabProfile | null = null;
  originalLab: LabProfile | null = null;
  isEditing = false;
  loading = false;
  saveSuccess = false;
  labAddress: string = '';

  constructor(private web3Service: Web3Service, private router: Router) {}

  async ngOnInit() {
    await this.loadLabProfile();
  }

  async loadLabProfile() {
    this.loading = true;
    try {
      await this.web3Service.ready();
      this.labAddress = await this.web3Service.getDefaultAccount();

      const labData = await this.web3Service.getLaboratoryByAddress(
        this.labAddress
      );
      if (labData) {
        this.lab = {
          labName: labData.labName ?? '',
          title: labData.title ?? '',
          firstName: labData.firstName ?? '',
          lastName: labData.lastName ?? '',
          branch: labData.branch ?? '',
          referredHospital: labData.referredHospital ?? '',
          registrationNumber: labData.registrationNumber ?? '',
          email: labData.email ?? '',
          phone: labData.phone ?? '',
          addressInfo: labData.addressInfo ?? '',
          website: labData.website ?? '',
          photo: labData.photo ?? '',
          name: `${labData.firstName ?? ''} ${labData.lastName ?? ''}`.trim(),
        };
        this.originalLab = { ...this.lab };
        console.log('Lab loaded:', this.lab);
      }
    } catch (err) {
      console.error('Failed to load lab:', err);
    } finally {
      this.loading = false;
    }
  }

  async saveProfileChanges() {
    if (!this.lab) return;

    this.loading = true;
    try {
      const fullName = this.lab.name.trim();
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      await this.web3Service.updateLabProfile(
        this.lab.labName,
        this.lab.title,
        firstName,
        lastName,
        this.lab.branch,
        this.lab.referredHospital,
        this.lab.registrationNumber,
        this.lab.email,
        this.lab.phone,
        this.lab.addressInfo,
        this.lab.website,
        this.lab.photo
      );

      this.originalLab = { ...this.lab };
      this.showSaveSuccess();
      this.isEditing = false;
      console.log('Lab updated on blockchain:', this.lab);
    } catch (err) {
      console.error('Failed to save lab profile:', err);
    } finally {
      this.loading = false;
    }
  }

  toggleEdit() {
    this.isEditing = !this.isEditing;
    if (!this.isEditing && this.originalLab) {
      this.lab = { ...this.originalLab };
    }
  }

  cancelEdit() {
    if (this.originalLab) {
      this.lab = { ...this.originalLab };
    }
    this.isEditing = false;
  }

  handleInputChange(value: string, field: string) {
    if (!this.lab) return;
    this.lab = {
      ...this.lab,
      [field]: value,
    };
  }

  showSaveSuccess() {
    this.saveSuccess = true;
    setTimeout(() => (this.saveSuccess = false), 3000);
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
    this.router.navigate(['/lab-dashboard']);
  }
}
