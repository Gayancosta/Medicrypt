import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  standalone: true,
  selector: 'app-lab-dashboard',
  imports: [CommonModule, RouterModule],
  templateUrl: './lab-dashboard.component.html',
  styleUrls: ['./lab-dashboard.component.scss'],
})
export class LabDashboardComponent implements OnInit {
  lab: any = null;

  pendingTests: any[] = [];
  readyResults: any[] = [];

  totalPatients = 0;

  constructor(private router: Router, private web3: Web3Service) {}

  async ngOnInit() {
    await this.web3.ready();
    await this.loadLabInfo();
    console.log('Lab info loaded:', this.lab);
    await this.loadPendingTests();
    await this.loadReadyResults();
    await this.loadPatientCount();
  }

  goBack() {
    this.router.navigate(['/']);
  }

  async loadLabInfo() {
    try {
      const address = await this.web3.getDefaultAccount();
      this.lab = await this.web3.getLaboratoryByAddress(address);
    } catch (err) {
      console.error('Failed to load lab info', err);
    }
  }

  async loadPendingTests() {
    try {
      const address = await this.web3.getDefaultAccount();
      this.pendingTests = await this.web3.getPendingLabTests(address);
    } catch (err) {
      console.error('Failed to load pending tests', err);
    }
  }

  async loadReadyResults() {
    try {
      const address = await this.web3.getDefaultAccount();
      this.readyResults = await this.web3.getReadyLabResults(address);
    } catch (err) {
      console.error('Failed to load ready results', err);
    }
  }

  async loadPatientCount() {
    try {
      const address = await this.web3.getDefaultAccount();
      const patients = await this.web3.getPatientsByLab(address);
      this.totalPatients = patients.length;
    } catch (err) {
      console.error('Failed to load patient count', err);
      this.totalPatients = 0;
    }
  }

  startTest(testId: string) {
    this.router.navigate(['/lab-test-manage', testId]);
  }
  async rejectTest(testId: string) {
    if (!confirm(`Are you sure you want to reject test ID: ${testId}?`)) return;

    try {
      await this.web3.rejectTest(testId);
      alert(`Test ID ${testId} rejected successfully.`);
      await this.loadPendingTests();
    } catch (err) {
      console.error(err);
      alert('Failed to reject test');
    }
  }

  async deliverResult(testId: string) {
    const storjPath = prompt('Enter the Storj file path for the result:');
    if (!storjPath) return;

    try {
      await this.web3.deliverResult(testId, storjPath);
      alert(`Result for test ID ${testId} delivered successfully.`);
      await this.loadReadyResults();
    } catch (err) {
      console.error(err);
      alert('Failed to deliver result');
    }
  }

  onNavigate(route: string) {
    const routesMap: Record<string, string> = {
      TESTS: '/lab-tests',
      PATIENTS: '/lab-patients',
      PROFILE: '/lab-profile',
    };
    this.router.navigate([routesMap[route] || '/']);
  }
}
