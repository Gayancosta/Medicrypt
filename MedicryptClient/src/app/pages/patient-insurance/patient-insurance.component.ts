import { Component, OnInit } from '@angular/core';
import { Web3Service } from '../../web3/web3.service';
import { CommonModule } from '@angular/common';

interface InsurancePlan {
  address: string;
  insuranceName: string;
  branch: string;
  insuranceType: string;
  insuranceCover: string;
  isRegistered: boolean;
  registrationDate?: number; // timestamp in seconds
}

@Component({
  selector: 'app-patient-insurance',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './patient-insurance.component.html',
  styleUrls: ['./patient-insurance.component.scss'],
})
export class PatientInsuranceComponent implements OnInit {
  patientAddress!: string;
  allInsurances: InsurancePlan[] = [];
  selectedInsurance?: InsurancePlan;
  canRegister: boolean = true;
  currentInsurance?: InsurancePlan;

  loading: boolean = false;

  constructor(private web3Service: Web3Service) {}

  async ngOnInit() {
    await this.web3Service.ready();
    this.patientAddress = await this.web3Service.getDefaultAccount();
    await this.loadInsurances();
    await this.loadPatientInsurance();
  }

  async loadInsurances() {
    this.loading = true;
    try {
      const insurances = await this.web3Service.getAllInsurances();
      this.allInsurances = insurances.map((i: any) => ({
        address: i.address,
        insuranceName: i.insuranceName,
        branch: i.branch,
        insuranceType: i.insuranceType,
        insuranceCover: i.insuranceCover,
        isRegistered: i.isRegistered,
        registrationDate: i.registrationDate, // optional, from contract
      }));
    } catch (err) {
      console.error('Failed to load insurances:', err);
    } finally {
      this.loading = false;
    }
  }

  async loadPatientInsurance() {
    try {
      // Step 1: Get patient insurance info including company address
      const insurance = await this.web3Service.getPatientInsurance(
        this.patientAddress
      );
      console.log('Patient insurance:', insurance);

      if (insurance && insurance.valid) {
        // Step 2: Fetch insurance details from the insurance company address
        const insuranceDetails = await this.web3Service.getInsuranceByAddress(
          insurance.insuranceCompanyAddr
        );
        console.log('Insurance plan details:', insuranceDetails);

        const startDate = Number(insurance.startDate); // convert BigInt to number
        const expiryDate = startDate + 365 * 24 * 60 * 60; // 1 year in seconds
        const now = Math.floor(Date.now() / 1000);

        this.canRegister = now >= expiryDate;

        this.currentInsurance = {
          ...insuranceDetails,
          registrationDate: startDate, // now a normal number
          insuranceCompanyAddr: insurance.insuranceCompanyAddr,
        };
      }
    } catch (err) {
      console.error('Failed to load patient insurance:', err);
    }
  }

  async registerInsurance(plan: InsurancePlan) {
    if (!this.canRegister) {
      alert(
        'You cannot change insurance until your current plan expires (1 year).'
      );
      return;
    }

    if (
      !confirm(`Send request to join ${plan.insuranceName} - ${plan.branch}?`)
    )
      return;

    try {
      this.loading = true;
      const patient = await this.web3Service.getDefaultAccount();
      console.log('Sending registration request:', {
        patient,
        insurance: plan.address,
        planName: plan.insuranceCover,
      });

      // Patient sends registration request to insurance company with plan name
      await this.web3Service.requestInsuranceRegistration(
        plan.address,
        plan.insuranceCover
      );

      alert(
        'Registration request sent successfully! Please wait for the insurance company to approve.'
      );

      await this.loadPatientInsurance();
    } catch (err) {
      console.error('Registration request failed', err);
      alert('Failed to send registration request.');
    } finally {
      this.loading = false;
    }
  }

  isInsuranceExpired(insurance: InsurancePlan) {
    if (!insurance.registrationDate) return true;
    const expiry = insurance.registrationDate + 365 * 24 * 60 * 60;
    const now = Math.floor(Date.now() / 1000);
    return now >= expiry;
  }
}
