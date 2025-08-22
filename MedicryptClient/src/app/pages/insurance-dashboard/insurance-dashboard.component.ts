import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  selector: 'app-insurance-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './insurance-dashboard.component.html',
  styleUrls: ['./insurance-dashboard.component.scss'],
})
export class InsuranceDashboardComponent implements OnInit {
  insurance: any;
  pendingRegistrations: any[] = [];
  pendingClaims: any[] = [];
  totalPatients: number = 0;

  constructor(private web3Service: Web3Service, private router: Router) {}

  async ngOnInit() {
    await this.web3Service.ready();
    await this.loadDashboard();
  }

  async loadDashboard() {
    try {
      const account = await this.web3Service.getDefaultAccount();
      this.insurance = await this.web3Service.getInsuranceByAddress(account);

      console.log('Insurance Contract:', this.insurance);

      this.pendingRegistrations =
        await this.web3Service.getPendingRegistrations(account);
      console.log('Pending Registrations:', this.pendingRegistrations);

      this.pendingClaims = await this.web3Service.getPendingClaims(account);
      console.log('Pending Claims:', this.pendingClaims);
      this.totalPatients = await this.web3Service.getTotalPatients(account);
    } catch (err) {
      console.error('Failed to load insurance dashboard', err);
    }
  }

  async approveRegistration(patientAddress: string) {
    try {
      console.log('Approving registration for:', patientAddress);
      await this.web3Service.approveRegistration(patientAddress);
      alert('Registration approved!');
      await this.loadDashboard();
    } catch (err) {
      console.error('Error approving registration', err);
    }
  }

  async rejectRegistration(patientAddress: string) {
    try {
      await this.web3Service.rejectRegistration(patientAddress);
      alert('Registration rejected.');
      await this.loadDashboard();
    } catch (err) {
      console.error('Error rejecting registration', err);
    }
  }

  async approveClaim(
    patientAddress: string,
    claimId: number,
    labRequestId: number
  ) {
    try {
      const account = await this.web3Service.getDefaultAccount();

      const claim = this.pendingClaims.find((c) => c.claimId === claimId);
      if (!claim) throw new Error(`Claim ${claimId} not found`);
      const claimAmount = claim.amount;

      const currentFunds = await this.web3Service.getInsuranceFunds(account);
      if (BigInt(currentFunds) < BigInt(claimAmount)) {
        const needed = BigInt(claimAmount) - BigInt(currentFunds);
        await this.web3Service.depositFunds(needed, account);
      }

      // Call approveClaim without sending ETH — contract uses insuranceFunds
      await this.web3Service.approveClaim(
        patientAddress,
        claimId,
        labRequestId,
        account
      );

      alert('Claim approved and lab test marked as paid!');
      await this.loadDashboard();
    } catch (err: any) {
      console.error('Error approving claim', err);
      alert('Error: ' + (err?.message || err));
    }
  }

  async rejectClaim(patientAddress: string, claimId: number) {
    try {
      await this.web3Service.rejectClaim(patientAddress, claimId);
      alert('Claim rejected.');
      await this.loadDashboard();
    } catch (err) {
      console.error('Error rejecting claim', err);
    }
  }
  displayWeiAsEther(wei: string) {
    try {
      const bn = BigInt(wei);
      const WEI_PER_ETHER = BigInt(1_000_000_000_000_000_000);
      const whole = bn / WEI_PER_ETHER;
      const remainder = bn % WEI_PER_ETHER;
      const decimal =
        remainder === BigInt(0)
          ? '0'
          : remainder.toString().padStart(18, '0').slice(0, 6);
      return `${whole}.${decimal} ETH`;
    } catch {
      return `${wei} wei`;
    }
  }
  goBack() {
    this.router.navigate(['/main-dashboard']);
  }

  onNavigate(page: string) {
    if (page === 'REGISTRATIONS')
      this.router.navigate(['/insurance/registrations']);
    else if (page === 'CLAIMS') this.router.navigate(['/insurance/claims']);
    else if (page === 'PATIENTS')
      this.router.navigate(['/insurance/customers']);
    else if (page === 'PROFILE') this.router.navigate(['/insurance/profile']);
  }
}
