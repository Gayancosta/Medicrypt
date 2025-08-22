import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

interface InsuranceProfile {
  insuranceName: string;
  insuranceType: string;
  cover: string;
  branch: string;
  registrationNumber: string;
  email: string;
  phone: string;
  addressInfo: string;
  title: string;
  firstName: string;
  lastName: string;
  name: string;
}

@Component({
  selector: 'app-insurance-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './insurance-profile.component.html',
  styleUrls: ['./insurance-profile.component.scss'],
})
export class InsuranceProfileComponent implements OnInit {
  insurance: InsuranceProfile | null = null;
  originalInsurance: InsuranceProfile | null = null;
  isEditing = false;
  loading = false;
  saveSuccess = false;
  insuranceAddress: string = '';

  constructor(private web3Service: Web3Service, private router: Router) {}

  async ngOnInit() {
    await this.loadInsuranceProfile();
  }

  async loadInsuranceProfile() {
    this.loading = true;
    try {
      await this.web3Service.ready();
      this.insuranceAddress = await this.web3Service.getDefaultAccount();

      const data = await this.web3Service.getInsuranceByAddress(
        this.insuranceAddress
      );
      if (data) {
        this.insurance = {
          insuranceName: data.insuranceName ?? '',
          insuranceType: data.insuranceType ?? '',
          cover: data.cover ?? '',
          branch: data.branch ?? '',
          registrationNumber: data.registrationNumber ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          addressInfo: data.addressInfo ?? '',
          title: data.title ?? '',
          firstName: data.firstName ?? '',
          lastName: data.lastName ?? '',
          name: `${data.firstName ?? ''} ${data.lastName ?? ''}`.trim(),
        };
        this.originalInsurance = { ...this.insurance };
        console.log('Insurance loaded:', this.insurance);
      }
    } catch (err) {
      console.error('Failed to load insurance profile:', err);
    } finally {
      this.loading = false;
    }
  }

  async saveProfileChanges() {
    if (!this.insurance) return;

    this.loading = true;
    try {
      await this.web3Service.updateInsuranceProfile(
        this.insurance.insuranceName,
        this.insurance.insuranceType,
        this.insurance.cover,
        this.insurance.branch,
        this.insurance.registrationNumber,
        this.insurance.email,
        this.insurance.phone,
        this.insurance.addressInfo,
        this.insurance.title,
        this.insurance.firstName,
        this.insurance.lastName
      );

      this.originalInsurance = { ...this.insurance };
      this.showSaveSuccess();
      this.isEditing = false;
      console.log('Insurance updated on blockchain:', this.insurance);
    } catch (err) {
      console.error('Failed to save insurance profile:', err);
    } finally {
      this.loading = false;
    }
  }

  toggleEdit() {
    this.isEditing = !this.isEditing;
    if (!this.isEditing && this.originalInsurance) {
      this.insurance = { ...this.originalInsurance };
    }
  }

  cancelEdit() {
    if (this.originalInsurance) {
      this.insurance = { ...this.originalInsurance };
    }
    this.isEditing = false;
  }

  handleInputChange(value: string, field: string) {
    if (!this.insurance) return;
    this.insurance = {
      ...this.insurance,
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
    this.router.navigate(['/insurance-dashboard']);
  }
}
