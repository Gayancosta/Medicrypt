import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Web3Service } from '../../web3/web3.service'; // ✅ Adjust path as needed

interface Laboratory {
  address: string;
  labName: string;
  addressInfo: string;
  branch: string;
  phone: string;
  email: string;
  role?: string;
}

interface LabRequest {
  labId: string;
  details: string;
  patientId?: string;
  doctorId?: string;
  requestDate?: Date;
  status?: 'pending' | 'accepted' | 'completed';
}

@Component({
  selector: 'app-request-lab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './request-lab.component.html',
  styleUrls: ['./request-lab.component.scss'],
})
export class RequestLabComponent implements OnInit {
  labId = '';
  details = '';
  recommendation = '';
  isSubmitting = false;
  showSuccessMessage = false;
  errorMessage = '';
  isLoadingLabs = true;

  doctorAddress = '';
  doctorName = '';

  recommendationId = '';

  laboratories: Laboratory[] = [];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private web3Service: Web3Service
  ) {}

  ngOnInit() {
    this.handleNavigationState();
    this.loadLaboratories();
    console.log(this.doctorAddress);
  }

  // store ID if you want to track

  handleNavigationState() {
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state) {
      const state = navigation.extras.state as any;

      this.recommendation = state.recommendation || '';
      this.details = state.details || '';
      this.recommendationId = state.recommendationId || '';
      this.doctorAddress = state.doctors || '';

      if (this.doctorAddress) {
        this.loadDoctorName(this.doctorAddress);
      }

      return;
    }

    const historyState = history.state;
    if (historyState) {
      this.recommendation = historyState.recommendation || '';
      this.details = historyState.recommendation || '';
      this.recommendationId = historyState.recommendationId || '';
      this.doctorAddress = historyState.doctorAddress || '';

      if (this.doctorAddress) {
        this.loadDoctorName(this.doctorAddress);
      }
    }

    this.route.queryParams.subscribe((params) => {
      if (params['recommendation']) {
        this.recommendation = params['recommendation'];
        this.details = params['recommendation'];
      }
      if (params['recommendationId']) {
        this.recommendationId = params['recommendationId'];
      }
      if (params['doctorAddress']) {
        this.doctorAddress = params['doctorAddress'];
        this.loadDoctorName(this.doctorAddress);
      }
    });
  }

  async loadDoctorName(address: string) {
    try {
      const name = await this.web3Service.getUserName(address);
      this.doctorName = name || address; // fallback to address if name not found
    } catch (error) {
      console.error('Failed to load doctor name:', error);
      this.doctorName = address; // fallback
    }
  }

  async loadLaboratories() {
    try {
      const rawLabs = await this.web3Service.getAllLaboratories();
      console.log('Loaded laboratories:', rawLabs);
      this.laboratories = rawLabs
        .filter((lab) => lab.isRegistered) // Optional: show only registered labs
        .map((lab) => ({
          address: lab.address,
          labName: lab.labName,
          addressInfo: lab.addressInfo,
          branch: lab.branch,
          phone: lab.phone,
          email: lab.email,
          // Optionally include role or specialties if you store them
        }));
    } catch (error) {
      this.errorMessage =
        'Failed to load laboratories. Please try again later.';
      console.error('Error loading labs:', error);
    } finally {
      this.isLoadingLabs = false;
    }
  }

  async onSubmit() {
    this.errorMessage = '';

    if (!this.labId || !this.details?.trim()) {
      this.errorMessage =
        'Please select a laboratory and provide test details.';
      return;
    }

    this.isSubmitting = true;

    try {
      // Determine if this request is based on a recommendation
      const isRecommended = !!this.recommendationId;
      const recId = isRecommended ? Number(this.recommendationId) : 0;

      // Request lab test
      await this.web3Service.requestLabTest(
        this.labId,
        this.details.trim(),
        this.doctorAddress || '0x0000000000000000000000000000000000000000',
        isRecommended,
        recId
      );

      this.showSuccessMessage = true;
      setTimeout(() => this.goBack(), 3000);
    } catch (error) {
      console.error('Failed to submit lab request:', error);
      this.errorMessage =
        'Something went wrong while sending the request. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  getSelectedLab(): Laboratory | undefined {
    return this.laboratories.find((lab) => lab.address === this.labId);
  }

  clearForm() {
    this.labId = '';
    this.details = this.recommendation;
    this.errorMessage = '';
  }

  goBack() {
    this.router.navigate(['/patient-dashboard']);
  }

  closeSuccessMessage() {
    this.showSuccessMessage = false;
  }
}
