import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

@Component({
  standalone: true,
  selector: 'app-researcher-dashboard',
  imports: [CommonModule, RouterModule],
  templateUrl: './researcher-dashboard.component.html',
  styleUrls: ['./researcher-dashboard.component.scss'],
})
export class ResearcherDashboardComponent implements OnInit {
  researcher: any = null;

  datasetRequests: any[] = [];
  publications: any[] = [];
  highlightedDataset: any = null;

  totalDatasets = 0;
  ongoingStudies = 0;

  constructor(private router: Router, private web3: Web3Service) {}

  async ngOnInit() {
    await this.web3.ready();
    await this.loadResearcherInfo();
    await this.loadDatasetRequests();
    await this.loadPublications();
    await this.loadDatasets();
    await this.loadStudies();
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

  async loadDatasetRequests() {
    try {
      const address = await this.web3.getDefaultAccount();
      // this.datasetRequests = await this.web3.getDatasetRequests(address);
    } catch (err) {
      console.error('Failed to load dataset requests', err);
    }
  }

  async loadPublications() {
    try {
      // this.publications = await this.web3.getPublicationsForResearcher();
    } catch (err) {
      console.error('Failed to load publications', err);
    }
  }

  async loadDatasets() {
    try {
      // const datasets = await this.web3.getDatasetsForResearcher();
      // this.totalDatasets = datasets.length;
      // this.highlightedDataset = datasets[0] || null;
    } catch (err) {
      console.error('Failed to load datasets', err);
    }
  }

  async loadStudies() {
    try {
      // this.ongoingStudies = await this.web3.getOngoingStudiesCount();
    } catch (err) {
      console.error('Failed to load studies', err);
      this.ongoingStudies = 0;
    }
  }

  respondToDatasetRequest(requestId: string, approved: boolean) {
    // TODO: call web3 method to approve/deny dataset request
    alert(`${approved ? 'Approved' : 'Denied'} dataset request ${requestId}`);
  }

  viewPublication(pubId: string) {
    // TODO: navigate to publication detail page
    alert(`View publication ${pubId}`);
  }

  onNavigate(route: string) {
    const routesMap: Record<string, string> = {
      DATASETS: '/researcher-datasets',
      STUDIES: '/researcher-studies',
      PUBLICATIONS: '/researcher-publications',
      COLLABORATORS: '/researcher-collaborators',
      PROFILE: '/researcher-profile',
      MAIN_DASHBOARD: '/main-dashboard',
    };
    this.router.navigate([routesMap[route] || '/']);
  }
}
