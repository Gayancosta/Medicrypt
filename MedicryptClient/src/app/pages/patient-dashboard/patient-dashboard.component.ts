import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';
import { CommonModule } from '@angular/common';

interface Notification {
  id: string;
  type:
    | 'DOCTOR_ACCESS_REQUEST'
    | 'LAB_PAYMENT_REQUEST'
    | 'DOCTOR_LAB_RECOMMENDATION'
    | 'PAYMENT_SUCCESSFUL'
    | 'CLAIM_PAYMENT';
  status?: 'pending' | 'approved' | 'denied';
  from: { name: string; address: string };
  details?: string;
  reportDetails?: { file: { name: string }; amount: string };
  timestamp: Date;
  _requestId?: number;
  _storjPath?: string;
}

@Component({
  selector: 'app-patient-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './patient-dashboard.component.html',
  styleUrls: ['./patient-dashboard.component.scss'],
})
export class PatientDashboardComponent implements OnInit {
  patientAddress!: string;
  patient: any;
  notifications: Notification[] = [];
  loading = false;

  appointments: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private web3Service: Web3Service
  ) {}

  async ngOnInit() {
    await this.web3Service.ready();
    this.patientAddress = await this.web3Service.getDefaultAccount();

    try {
      // Get patient name
      const user = await this.web3Service.getUserName(this.patientAddress);

      // Get patient insurance from blockchain
      const insuranceRaw = await this.web3Service.getPatientInsurance(
        this.patientAddress
      );

      // Convert BigInt startDate to number
      const startDate = Number(insuranceRaw.startDate);

      // Build insurance object
      const insurance = insuranceRaw.valid
        ? {
            planName: insuranceRaw.planName,
            registrationDate: startDate,
            active: insuranceRaw.active,
            insuranceCompanyAddr: insuranceRaw.insuranceCompanyAddr,
            valid: insuranceRaw.valid,
          }
        : null;

      // Combine into patient object
      this.patient = {
        name: user || 'Patient',
        insurance: insurance,
      };
    } catch (err) {
      console.error('Failed to load patient or insurance', err);
      this.patient = { name: 'Patient', insurance: null };
    }

    await this.loadOnChainPaymentRequests();
    await this.loadNewRecommendations();
    await this.loadAppointments();

    console.log('Patient data loaded:', this.patient);
    console.log('appointments:', this.appointments);

    // If patient has valid insurance, load claims requests
    if (this.patient.insurance?.valid) {
      await this.loadClaimsRequests();
    }
  }

  get accessRequests() {
    return this.notifications.filter(
      (n) => n.type === 'DOCTOR_ACCESS_REQUEST' && n.status === 'pending'
    );
  }

  get paymentRequests() {
    return this.notifications.filter(
      (n) => n.type === 'LAB_PAYMENT_REQUEST' && n.status === 'pending'
    );
  }

  get labRecommendations() {
    return this.notifications.filter(
      (n) =>
        n.type === 'DOCTOR_LAB_RECOMMENDATION' &&
        (n.status === 'pending' || !n.status)
    );
  }

  get paymentConfirmations() {
    return this.notifications.filter((n) => n.type === 'PAYMENT_SUCCESSFUL');
  }

  get claimsRequests() {
    return this.notifications.filter(
      (n) => n.type === 'CLAIM_PAYMENT' && n.status === 'pending'
    );
  }

  get upcomingAppointments() {
    const today = new Date();

    return this.appointments.filter((appt) => {
      const apptDate = new Date(appt.date + 'T' + appt.time);
      return !appt.isCanceled && appt.status === 1 && apptDate >= today;
    });
  }

  async loadAppointments() {
    try {
      const patient = await this.web3Service.getDefaultAccount();
      const appointments = await this.web3Service.getAppointmentsByPatient(
        patient
      );

      // Fetch hospital details for each appointment
      const appointmentsWithHospital = await Promise.all(
        appointments.map(async (appt) => {
          const hospital = await this.getHospitalByAddress(appt.hospital);
          return { ...appt, hospital };
        })
      );

      this.appointments = appointmentsWithHospital;
      const appointmentsWithDoctor = await Promise.all(
        appointmentsWithHospital.map(async (appt) => {
          const doctor = await this.getDoctorByAddress(appt.doctor);
          return { ...appt, doctor };
        })
      );

      this.appointments = appointmentsWithDoctor;
    } catch (err) {
      console.error('Failed to load appointments', err);
    }
  }

  async getHospitalByAddress(address: string): Promise<any> {
    try {
      const hospitalDetails = await this.web3Service.getHospitalByAddress(
        address
      );
      return { ...hospitalDetails, address };
    } catch (error) {
      console.error('Failed to fetch hospital details:', error);
      return null;
    }
  }

  async getDoctorByAddress(address: string): Promise<any> {
    try {
      const doctorDetails = await this.web3Service.getDoctorByAddress(address);
      return { ...doctorDetails, address };
    } catch (error) {
      console.error('Failed to fetch doctor details:', error);
    }
    return null;
  }

  async loadOnChainPaymentRequests() {
    try {
      const payments = await this.web3Service.getPatientPaymentRequests(
        this.patientAddress
      );

      console.log('Loaded on-chain payment requests:', payments);

      const paymentNotifs: Notification[] = await Promise.all(
        payments.map(async (p: any) => {
          const labName =
            (await this.web3Service.getUserName(p.lab).catch(() => 'Lab')) ||
            'Lab';
          return {
            id: `pay-${p.id}`,
            type: 'LAB_PAYMENT_REQUEST',
            status: 'pending',
            from: { name: labName, address: p.lab },
            reportDetails: { file: { name: p.testName }, amount: p.fee },
            timestamp: new Date(),
            _requestId: p.id,
            _storjPath: p.storjPath,
          };
        })
      );

      this.notifications = [
        ...this.notifications.filter((n) => n.type !== 'LAB_PAYMENT_REQUEST'),
        ...paymentNotifs,
      ];
    } catch (err) {
      console.error('Failed to load on-chain payment requests', err);
    }
  }

  async loadNewRecommendations() {
    try {
      const recommendations =
        await this.web3Service.getUnfulfilledRecommendationsWithIds(
          this.patientAddress
        );

      const recNotifs: Notification[] = recommendations.map((rec) => ({
        id: rec.id.toString(),
        type: 'DOCTOR_LAB_RECOMMENDATION',
        status: 'pending',
        details: rec.details,
        timestamp: new Date(rec.timestamp * 1000),
        from: { name: rec.doctorName || 'Unknown Doctor', address: rec.doctor },
      }));

      this.notifications = [...this.notifications, ...recNotifs];
    } catch (err) {
      console.error('Error loading recommendations:', err);
    }
  }

  async loadClaimsRequests() {
    // Convert unpaid lab requests to claim requests if insurance exists
    try {
      const payments = await this.web3Service.getPatientPaymentRequests(
        this.patientAddress
      );
      const claimNotifs: Notification[] = payments
        .filter((p) => p.fee && p.insuranceCovered)
        .map((p) => ({
          id: `claim-${p.id}`,
          type: 'CLAIM_PAYMENT',
          status: 'pending',
          from: { name: p.labName || 'Lab', address: p.lab },
          reportDetails: { file: { name: p.testName }, amount: p.fee },
          timestamp: new Date(),
          _requestId: p.id,
        }));

      this.notifications = [
        ...this.notifications.filter((n) => n.type !== 'CLAIM_PAYMENT'),
        ...claimNotifs,
      ];
    } catch (err) {
      console.error('Error loading claim requests:', err);
    }
  }

  async onPayForLabRequest(notificationId: string) {
    const notif = this.notifications.find((n) => n.id === notificationId);
    if (!notif) return alert('Notification not found');

    const requestId = notif._requestId;
    const feeWei = notif.reportDetails?.amount;
    if (!requestId || !feeWei) return alert('Invalid payment data');

    const confirmPay = confirm(
      `Pay ${this.displayWeiAsEther(feeWei)} ETH for ${
        notif.reportDetails?.file?.name
      }?`
    );
    if (!confirmPay) return;

    try {
      await this.web3Service.payForLabTest(requestId, feeWei);

      notif.status = 'approved';
      this.notifications.unshift({
        id: `paid-${requestId}-${Date.now()}`,
        type: 'PAYMENT_SUCCESSFUL',
        from: { name: notif.from.name, address: notif.from.address },
        details: `Payment of ${this.displayWeiAsEther(
          feeWei
        )} ETH processed for ${notif.reportDetails?.file?.name}`,
        timestamp: new Date(),
      });

      await this.loadOnChainPaymentRequests();
      alert('Payment successful');
    } catch (err) {
      console.error('Payment failed', err);
      alert('Payment failed or rejected');
    }
  }

  async requestInsuranceClaim(notif: Notification) {
    if (!notif._requestId) return alert('Invalid claim request');

    const confirmClaim = confirm(
      `Send insurance claim for ${notif.reportDetails?.file?.name}?`
    );
    if (!confirmClaim) return;

    try {
      this.loading = true;

      const patientAddr = await this.web3Service.getDefaultAccount();
      const details = `Claim for lab report: ${notif.reportDetails?.file?.name}`;
      const amount = notif.reportDetails?.amount;
      const labRequestId = notif._requestId; // ✅ link claim to lab test

      if (typeof amount === 'undefined') {
        alert('Invalid claim amount.');
        return;
      }

      // Call smart contract function to request claim with labRequestId
      await this.web3Service.requestClaim(details, amount, labRequestId, {
        from: patientAddr,
      });

      // Keep notification as pending until insurance approves
      notif.status = 'pending';

      alert(`Insurance claim request submitted. Waiting for approval.`);
    } catch (err) {
      console.error('Failed to submit insurance claim', err);
      alert('Failed to send insurance claim.');
    } finally {
      this.loading = false;
    }
  }

  viewDocument(storjPath: string) {
    if (!storjPath) return alert('No document path available');
    window.open(`http://localhost:3000/download/${storjPath}`, '_blank');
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

  onRespondToRequest(notificationId: string, response: 'approved' | 'denied') {
    const notif = this.notifications.find((n) => n.id === notificationId);
    if (notif) notif.status = response;
  }

  formatDateTime(date: Date) {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  onNavigate(page: string, notification?: Notification) {
    switch (page) {
      case 'RECORDS':
        this.router.navigate(['/patient/records']);
        break;
      case 'REQUEST_LAB':
        this.router.navigate(['/patient/lab'], {
          state: {
            recommendation: notification?.details,
            recommendationId: notification?.id,
            doctorAddress: notification?.from.address,
          },
        });
        break;
      case 'APPOINTMENT':
        this.router.navigate(['/patient/appointment']);
        break;
      case 'CLAIMS':
        this.router.navigate(['/patient/insurance']);
        break;
      case 'ACCESS':
        this.router.navigate(['/patient/access']);
        break;
      case 'PROFILE':
        this.router.navigate(['/patient/profile']);
        break;
    }
  }

  goBack() {
    this.router.navigate(['/patients']);
  }
}
