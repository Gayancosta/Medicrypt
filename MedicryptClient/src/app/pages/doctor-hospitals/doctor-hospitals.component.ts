import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  selector: 'app-doctor-hospitals',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './doctor-hospitals.component.html',
  styleUrls: ['./doctor-hospitals.component.scss'],
})
export class DoctorHospitalsComponent implements OnInit {
  hospitals: any[] = [];
  requestedHospitals: { hospital: string; status: bigint }[] = [];
  approvedHospitals: any[] = [];

  availableHospitals: any[] = [];
  pendingRequests: any[] = [];

  loading = true;
  error = '';

  constructor(private web3: Web3Service) {}

  async ngOnInit() {
    try {
      await this.web3.ready();
      await this.loadHospitals();
      await this.loadRequestedHospitals();
      await this.loadApprovedHospitals();
      this.filterHospitals();
    } catch (err) {
      console.error('Failed to load hospital data:', err);
      this.error = 'Failed to load hospital data.';
    } finally {
      this.loading = false;
    }
  }

  async loadHospitals() {
    this.hospitals = await this.web3.getAllHospitals();
  }

  async loadRequestedHospitals() {
    const rawRequests = await this.web3.getDoctorHospitalRequests();

    // Convert status from string (or number) to BigInt
    this.requestedHospitals = rawRequests.map((r: any) => ({
      hospital: r.hospital,
      status: BigInt(r.status),
    }));

    console.log('Requested Hospitals:', this.requestedHospitals);
  }

  async loadApprovedHospitals() {
    const approvedAddresses = await this.web3.getMyHospitals();
    this.approvedHospitals = this.hospitals.filter((h) =>
      approvedAddresses.includes(h.address)
    );
  }

  filterHospitals() {
    this.pendingRequests = this.hospitals.filter((h) =>
      this.requestedHospitals.some(
        (r) => r.hospital === h.address && r.status === 0n
      )
    );

    this.availableHospitals = this.hospitals.filter(
      (h) =>
        !this.pendingRequests.some((p) => p.address === h.address) &&
        !this.approvedHospitals.some((a) => a.address === h.address)
    );
  }

  async requestToWork(hospitalAddress: string) {
    try {
      await this.web3.requestToWork(hospitalAddress);
      alert('Request sent to hospital!');
      await this.loadRequestedHospitals();
      this.filterHospitals(); // re-filter after requesting
    } catch (err) {
      console.error('Request failed:', err);
      alert('Failed to send request.');
    }
  }

  isRequested(address: string): boolean {
    return this.requestedHospitals.some(
      (r) => r.hospital === address && r.status === 0n
    );
  }

  async leaveWork(hospitalAddress: string) {
    try {
      await this.web3.leaveWork(hospitalAddress);
      alert('You have left the hospital.');
      await this.loadApprovedHospitals();
      this.filterHospitals();
    } catch (err) {
      console.error('Failed to leave hospital:', err);
      alert('Failed to leave hospital.');
    }
  }
}
