import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';
import * as CryptoJS from 'crypto-js';

interface MedicalRecord {
  id: string;
  type:
    | 'Prescription'
    | 'Lab Result'
    | 'Doctor Visit'
    | 'Surgery'
    | 'Emergency Visit';
  date: string;
  details?: string; // can keep summary if needed
  doctor?: string;
  lab?: string;
  provider?: string;
  icon?: string;
  diagnosis?: string;
  medications?: string;
  notes?: string;
  file?: {
    name: string;
    size: number;
    url?: string;
    type?: string;
    isPaid?: boolean;
  };
}

@Component({
  selector: 'app-medical-records',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './medical-records.component.html',
  styleUrls: ['./medical-records.component.scss'],
})
export class MedicalRecordsComponent implements OnInit {
  records: MedicalRecord[] = [];
  title = 'Your Medical History';
  loading = false;
  selectedPrescription: MedicalRecord | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private web3Service: Web3Service
  ) {}

  async ngOnInit(): Promise<void> {
    await this.waitForAccount();
    this.loadMedicalRecords();
    console.log('Medical Records Component Initialized', this.records);
  }
  openPrescription(record: MedicalRecord) {
    this.selectedPrescription = record;
    console.log('Selected Prescription:', this.selectedPrescription);
  }

  closePrescription() {
    this.selectedPrescription = null;
  }
  private async waitForAccount(): Promise<void> {
    let account: string | null = null;
    let retries = 10;

    while (!account && retries > 0) {
      account = await this.web3Service.getDefaultAccount();
      if (!account) {
        await new Promise((resolve) => setTimeout(resolve, 500)); // wait 0.5s
      }
      retries--;
    }

    if (!account) {
      alert('No Web3 account detected. Please log in to MetaMask.');
    }
  }

  async loadMedicalRecords() {
    this.loading = true;
    try {
      const patient = await this.web3Service.getDefaultAccount();
      console.log('Patient address:', patient);

      // 🔹 Fetch prescriptions
      const prescriptions = await this.web3Service.getPrescriptions(patient);
      console.log('Loaded prescriptions:', prescriptions);

      // 🔹 Fetch lab reports
      const labReports = await this.web3Service.getAllReports(patient);
      console.log('Loaded lab reports:', labReports);

      // 🔹 Transform prescriptions
      const prescriptionRecords = await Promise.all(
        prescriptions.map(async (p: any) => {
          const doctorName = p.doctor
            ? await this.web3Service.getUserName(p.doctor)
            : 'Unknown Doctor';

          const fileName = p.storjPath?.split('/').pop() || 'Unknown File';
          const baseName = fileName.replace(/-\d+$/, '');
          const extension = baseName.split('.').pop()?.toLowerCase() || '';

          return {
            id: `RX${p.id}`,
            type: 'Prescription',
            date: p.timestamp
              ? new Date(Number(p.timestamp) * 1000).toISOString()
              : new Date().toISOString(),
            details: p.diagnosis || 'Prescription issued',
            diagnosis: p.diagnosis || 'N/A',
            medications: p.medications || 'N/A',
            notes: p.notes || 'N/A',
            doctor: doctorName,
            icon: '💊',
            file: p.storjPath
              ? {
                  name: fileName,
                  size: 0,
                  url: p.storjPath,
                  type: this.getMimeType(extension),
                  isPaid: true,
                }
              : undefined,
          } as MedicalRecord;
        })
      );

      // 🔹 Transform lab reports
      const labRecords = await Promise.all(
        labReports.map(async (r: any) => {
          const labName = r.lab
            ? await this.web3Service.getUserName(r.lab)
            : 'Unknown Lab';

          const fileName = r.storjPath?.split('/').pop() || 'Unknown File';
          const baseName = fileName.replace(/-\d+$/, '');
          const extension = baseName.split('.').pop()?.toLowerCase() || '';

          return {
            id: `LR${r.id}`,
            type: 'Lab Result',
            date: r.timestamp
              ? new Date(Number(r.timestamp) * 1000).toISOString()
              : new Date().toISOString(),
            details: r.testName || r.details || 'Lab test result',
            lab: labName,
            icon: '🧪',
            file: r.storjPath
              ? {
                  name: fileName,
                  size: 0,
                  url: r.storjPath,
                  type: this.getMimeType(extension),
                  isPaid: r.isPaid ?? false, // some reports may need payment
                }
              : undefined,
          } as MedicalRecord;
        })
      );

      // 🔹 Merge prescriptions + lab reports
      this.records = [...prescriptionRecords, ...labRecords];
    } catch (err) {
      console.error('Error loading medical records', err);
    }
    this.loading = false;
  }

  private getMimeType(extension: string): string {
    const map: { [key: string]: string } = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      pdf: 'application/pdf',
      txt: 'text/plain',
    };
    return map[extension.toLowerCase()] || 'application/octet-stream';
  }

  get sortedRecords(): MedicalRecord[] {
    return [...this.records].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  getRecordTypeClass(type: string): string {
    switch (type) {
      case 'Doctor Visit':
        return 'bg-blue-500';
      case 'Lab Result':
        return 'bg-green-500';
      case 'Prescription':
        return 'bg-purple-500';
      case 'Surgery':
        return 'bg-red-500';
      case 'Emergency Visit':
        return 'bg-orange-500';
      default:
        return 'bg-gray-500';
    }
  }

  formatFileSize(bytes: number): string {
    return Math.round(bytes / 1024) + ' KB';
  }

  downloadFile(record: MedicalRecord) {
    if (record.file?.url) {
      console.log('Downloading:', record.file.name);
      window.open(record.file.url, '_blank');
    }
  }

  async viewFile(record: any) {
    try {
      console.log('Viewing file:', record.file);

      // 🔹 Check payment status first
      if (!record.file.isPaid) {
        alert('You must pay before viewing this file.');
        return;
      }

      // 🔹 Get user account & AES key
      const account = await this.web3Service.getDefaultAccount();
      const aesKey = await this.web3Service.getSharedKey(
        account,
        record.file.url
      );

      if (!aesKey) {
        alert('Access not granted yet.');
        return;
      }

      // 🔹 Request backend to fetch + decrypt file
      const response = await fetch(
        `http://localhost:3000/retrieve/${encodeURIComponent(
          record.file.name
        )}`,
        {
          headers: {
            'x-aes-key': aesKey, // backend expects this
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Backend error: ${response.statusText}`);
      }

      const decryptedBlob = await response.blob();
      const url = URL.createObjectURL(decryptedBlob);

      // 🔹 Navigate to file viewer
      this.router.navigate(['/file-viewer'], {
        state: {
          fileUrl: url,
          fileType: record.file.type,
          fileName: record.file.name,
        },
      });
    } catch (err) {
      console.error('Failed to view file:', err);
      alert('Failed to view file');
    }
  }

  goBack() {
    this.router.navigate(['/patient-dashboard']);
  }
}
