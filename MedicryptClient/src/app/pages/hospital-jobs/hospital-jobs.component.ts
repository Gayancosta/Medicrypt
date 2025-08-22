import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Web3Service } from '../../web3/web3.service';

interface Request {
  doctor: string;
  doctorName: string;
  status: number; // 0 = Pending, 1 = Approved, 2 = Rejected
}

@Component({
  selector: 'app-hospital-jobs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hospital-jobs.component.html',
  styleUrls: ['./hospital-jobs.component.scss'],
})
export class HospitalJobsComponent implements OnInit {
  requests: Request[] = [];
  loading = false;
  error = '';

  constructor(private web3Service: Web3Service) {}

  async ngOnInit() {
    await this.web3Service.ready();
    await this.loadRequests();
    console.log(this.requests);
  }

  async loadRequests() {
    this.loading = true;
    this.error = '';
    try {
      const rawRequests = await this.web3Service.getMyRequests();
      this.requests = await Promise.all(
        rawRequests.map(async (req: any) => {
          const doctorAddress = req.doctor ?? req.hospital ?? '';
          const doctorName = doctorAddress
            ? await this.web3Service.getUserName(doctorAddress)
            : '';
          return {
            doctor: doctorAddress,
            doctorName,
            status: Number(req.status),
          };
        })
      );
    } catch (err) {
      console.error('Failed to load requests', err);
      this.error = 'Failed to load requests.';
    } finally {
      this.loading = false;
    }
  }

  async respond(doctorAddress: string, approve: boolean) {
    try {
      await this.web3Service.respondToRequest(doctorAddress, approve);
      alert(`Request ${approve ? 'approved' : 'rejected'}`);
      await this.loadRequests();
    } catch (err) {
      console.error('Failed to respond', err);
      alert('Failed to process request');
    }
  }

  async removeDoctor(doctorAddress: string) {
    if (!confirm('Are you sure you want to remove this doctor?')) return;
    try {
      await this.web3Service.removeDoctor(doctorAddress);
      alert('Doctor removed successfully');
      await this.loadRequests();
    } catch (err) {
      console.error('Failed to remove doctor', err);
      alert('Failed to remove doctor');
    }
  }

  get pendingRequests() {
    return this.requests.filter((r) => r.status === 0);
  }

  get approvedRequests() {
    return this.requests.filter((r) => r.status === 1);
  }

  get rejectedRequests() {
    return this.requests.filter((r) => r.status === 2);
  }

  getStatusText(status: number): string {
    switch (status) {
      case 0:
        return 'Pending';
      case 1:
        return 'Approved';
      case 2:
        return 'Rejected';
      default:
        return 'Unknown';
    }
  }
}
