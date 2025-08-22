import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  selector: 'app-insurance-registrations',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './insurance-registrations.component.html',
  styleUrls: ['./insurance-registrations.component.scss'],
})
export class InsuranceRegistrationsComponent implements OnInit {
  insurance: any;
  pendingRegistrations: any[] = [];
  approvedRegistrations: any[] = []; // full objects, not just address
  loading = false;

  constructor(private web3Service: Web3Service, private router: Router) {}

  async ngOnInit() {
    await this.web3Service.ready();
    await this.loadRegistrations();
  }

  async loadRegistrations() {
    try {
      this.loading = true;
      const account = await this.web3Service.getDefaultAccount();
      this.insurance = await this.web3Service.getInsuranceByAddress(account);

      this.pendingRegistrations =
        await this.web3Service.getPendingRegistrations(account);

      this.approvedRegistrations =
        await this.web3Service.getApprovedRegistrations(account);

      console.log('Pending Registrations:', this.pendingRegistrations);
      console.log('Approved Registrations:', this.approvedRegistrations);
      // 👆 returns array of objects: { patient, patientName, planName, requestDate, approvedDate }
    } catch (err) {
      console.error('Failed to load registrations', err);
    } finally {
      this.loading = false;
    }
  }

  async approveRegistration(patientAddress: string) {
    try {
      await this.web3Service.approveRegistration(patientAddress);
      alert('Registration approved!');
      await this.loadRegistrations();
    } catch (err) {
      console.error('Error approving registration', err);
      alert('Approval failed.');
    }
  }

  async rejectRegistration(patientAddress: string) {
    try {
      await this.web3Service.rejectRegistration(patientAddress);
      alert('Registration rejected.');
      await this.loadRegistrations();
    } catch (err) {
      console.error('Error rejecting registration', err);
      alert('Rejection failed.');
    }
  }

  shortAddress(addr: string, left = 6, right = 4) {
    return `${addr.slice(0, left)}...${addr.slice(-right)}`;
  }

  goBack() {
    this.router.navigate(['/insurance-dashboard']);
  }
}
