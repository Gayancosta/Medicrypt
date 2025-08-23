import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Web3Service } from '../../web3/web3.service';
import { Router, RouterModule } from '@angular/router';
import * as CryptoJS from 'crypto-js';

interface LabTestRequest {
  id: string;
  patient: string;
  patientName: string;
  doctor: string;
  doctorName: string;
  lab: string;
  details: string;
  fee: number;
  isFeeSet: boolean;
  isPaid: boolean;
  storjPath: string;
  filename: string;
  mimeType: string;
  resultUploaded: boolean;
  isRecommendedByDoctor: boolean;
  started: boolean;
  rejected: boolean;
}

@Component({
  selector: 'app-lab-tests',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './lab-tests.component.html',
  styleUrls: ['./lab-tests.component.scss'],
})
export class LabTestsComponent implements OnInit {
  labTests: LabTestRequest[] = [];
  loading = false;
  errorMessage = '';

  constructor(private router: Router, private web3Service: Web3Service) {}

  async ngOnInit() {
    await this.web3Service.ready();
    await this.loadLabTests();
    console.log('Lab tests loaded:', this.labTests);
  }

  async loadLabTests() {
    try {
      this.loading = true;
      const labAccount = await this.web3Service.getDefaultAccount();

      this.labTests = await this.web3Service.getLabRequests(labAccount);

      this.labTests = await Promise.all(
        this.labTests.map(async (test) => {
          let filename = '';
          let mimeType = 'application/octet-stream';

          if (test.storjPath) {
            // Extract last part after "/"
            const parts = test.storjPath.split('/');
            filename = parts[parts.length - 1];

            // Handle Storj filenames: name.ext-12345
            let baseName = filename;
            if (filename.includes('-')) {
              baseName = filename.split('-')[0]; // cut off "-timestamp"
            }

            // Get extension properly
            const extParts = baseName.split('.');
            if (extParts.length > 1) {
              const extension = extParts[extParts.length - 1];
              mimeType = this.getMimeType(extension);
            }
          }

          // ✅ Fix: initialize variables outside blocks
          let patientName = '';
          let doctorName = '';

          if (test.patient) {
            patientName = await this.web3Service.getUserName(test.patient);
          }
          if (test.doctor) {
            doctorName = await this.web3Service.getUserName(test.doctor);
          }

          return {
            ...test,
            filename,
            mimeType,
            patientName,
            doctorName,
          };
        })
      );
    } catch (err) {
      console.error(err);
      this.errorMessage = 'Failed to load lab tests';
    } finally {
      this.loading = false;
    }
  }

  private getMimeType(extension: string): string {
    const map: { [key: string]: string } = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      pdf: 'application/pdf',
      txt: 'text/plain',
      gif: 'image/gif',
      mp4: 'video/mp4',
      mp3: 'audio/mpeg',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      csv: 'text/csv',
      json: 'application/json',
      // Add more if needed
    };

    const ext = extension.toLowerCase();
    return map[ext] || 'application/octet-stream'; // fallback
  }

  startTest(testId: string) {
    this.router.navigate(['/lab-test-manage', testId]);
  }
  async rejectTest(testId: string) {
    if (!confirm(`Are you sure you want to reject test ID: ${testId}?`)) return;

    try {
      await this.web3Service.rejectTest(testId);
      alert(`Test ID ${testId} rejected successfully.`);
      await this.loadLabTests();
    } catch (err) {
      console.error(err);
      alert('Failed to reject test');
    }
  }

  async viewOwnFile(file: {
    storjPath: string;
    filename: string;
    type: string;
  }) {
    try {
      // 1️⃣ Get wrapped AES key from blockchain
      const wrappedKey = await this.web3Service.getOwnDocumentKey(
        file.storjPath
      );
      const labAddress = await this.web3Service.getDefaultAccount();

      console.log('Wrapped Key:', wrappedKey);
      console.log('Patient Address:', labAddress);

      if (!wrappedKey || !labAddress) {
        alert('Access not granted yet. Please request permission.');
        return;
      }

      // 2️⃣ Request backend to retrieve + decrypt the file
      const response = await fetch(
        `http://localhost:3000/files/retrieve/${encodeURIComponent(
          file.filename
        )}`,
        {
          headers: {
            'x-wrapped-key': wrappedKey, // send the wrapped AES key
            'x-patient-address': labAddress, // let backend unwrap
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Backend error: ${response.statusText}`);
      }

      // 3️⃣ Convert backend response to Blob and create object URL
      const fileBlob = await response.blob();
      const url = URL.createObjectURL(fileBlob);

      // 4️⃣ Navigate to file viewer with file info
      this.router.navigate(['/file-viewer'], {
        state: {
          fileUrl: url,
          fileType: file.type,
          fileName: file.filename,
        },
      });
    } catch (err) {
      console.error('View file error:', err);
      alert('Failed to view file');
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
}
