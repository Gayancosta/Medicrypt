import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Web3Service } from '../../web3/web3.service';

@Component({
  standalone: true,
  selector: 'app-researcher-dashboard',
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './researcher-dashboard.component.html',
  styleUrls: ['./researcher-dashboard.component.scss'],
})
export class ResearcherDashboardComponent implements OnInit {
  researcher: any = null;
  searchQuery: string = '';
  allPrescriptions: any[] = []; // all loaded prescriptions
  prescriptions: any[] = []; // filtered prescriptions
  loading: boolean = false;

  private searchTimeout: any; // debounce

  constructor(private router: Router, private web3: Web3Service) {}

  async ngOnInit() {
    await this.web3.ready();
    await this.loadResearcherInfo();
    await this.loadAllPrescriptions();
  }

  goBack() {
    this.router.navigate(['/']);
  }

  async loadResearcherInfo() {
    try {
      const address = await this.web3.getDefaultAccount();
      this.researcher = await this.web3.getResearcherByAddress(address);
    } catch (err) {
      console.error('Failed to load researcher info', err);
    }
  }

  async loadAllPrescriptions() {
    this.loading = true;
    try {
      // load all prescriptions once
      this.allPrescriptions = await this.web3.getPrescriptionsByDiagnosis('');
      this.prescriptions = [...this.allPrescriptions];
    } catch (err) {
      console.error('Error fetching prescriptions:', err);
      this.allPrescriptions = [];
      this.prescriptions = [];
    } finally {
      this.loading = false;
    }
  }

  onSearchQueryChange(query: string) {
    // debounce search
    if (this.searchTimeout) clearTimeout(this.searchTimeout);

    this.searchTimeout = setTimeout(() => {
      this.performSearch(query);
    }, 300);
  }

  private performSearch(query: string) {
    if (!query.trim()) {
      this.prescriptions = [...this.allPrescriptions];
      return;
    }

    const q = query.toLowerCase();
    this.prescriptions = this.allPrescriptions.filter((p) =>
      p.diagnosis.toLowerCase().includes(q)
    );
  }
}
