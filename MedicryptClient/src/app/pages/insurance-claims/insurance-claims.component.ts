import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  selector: 'app-insurance-claims',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './insurance-claims.component.html',
  styleUrls: ['./insurance-claims.component.scss'],
})
export class InsuranceClaimsComponent implements OnInit {
  insurance: any;
  pendingClaims: any[] = [];
  approvedClaims: any[] = [];
  rejectedClaims: any[] = [];

  constructor(private web3Service: Web3Service, private router: Router) {}

  async ngOnInit() {
    await this.web3Service.ready();
    await this.loadClaims();
  }

  async loadClaims() {
    try {
      const account = await this.web3Service.getDefaultAccount();
      this.insurance = await this.web3Service.getInsuranceByAddress(account);

      this.pendingClaims = await this.web3Service.getPendingClaims(account);
      this.approvedClaims = await this.web3Service.getApprovedClaims(account);
      this.rejectedClaims = await this.web3Service.getRejectedClaims(account);

      console.log('Pending Claims:', this.pendingClaims);
      console.log('Approved Claims:', this.approvedClaims);
      console.log('Rejected Claims:', this.rejectedClaims);
    } catch (err) {
      console.error('Failed to load claims', err);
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

      await this.web3Service.approveClaim(
        patientAddress,
        claimId,
        labRequestId,
        account
      );

      alert('Claim approved and lab test marked as paid!');
      await this.loadClaims();
    } catch (err: any) {
      console.error('Error approving claim', err);
      alert('Error: ' + (err?.message || err));
    }
  }

  async rejectClaim(patientAddress: string, claimId: number) {
    try {
      await this.web3Service.rejectClaim(patientAddress, claimId);
      alert('Claim rejected.');
      await this.loadClaims();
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
    this.router.navigate(['/insurance/dashboard']);
  }
}
