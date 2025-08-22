import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as CryptoJS from 'crypto-js';

@Component({
  selector: 'app-patient-details',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './patient-details.component.html',
  styleUrls: ['./patient-details.component.scss'],
})
export class PatientDetailsComponent implements OnInit {
  patientAddress!: string;
  patient: any;
  role: string = '';

  patientFiles: Array<{
    storjPath: string;
    filename: string;
    category: string;
    type: string;
    hasAccess: boolean;
  }> = [];

  labReports: any[] = [];
  prescriptions: any[] = [];
  patientFilesByCategory: { [category: string]: any[] } = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private web3Service: Web3Service
  ) {
    const nav = this.router.getCurrentNavigation();
    this.patientAddress = nav?.extras?.state?.['patientAddress'] || '';
  }

  async ngOnInit() {
    if (this.patientAddress) {
      await this.web3Service.ready();

      // get logged-in account role
      const account = await this.web3Service.getDefaultAccount();
      this.role = await this.web3Service.getUserRole(account);

      this.patient = await this.web3Service.getPatientByAddress(
        this.patientAddress
      );

      await this.loadPatientFiles();

      // ✅ only load medical data if role is doctor or patient
      if (this.role === 'doctor' || this.role === 'patient') {
        await this.loadMedicalData();
      }
    }
  }

  get fileCategories(): string[] {
    return Object.keys(this.patientFilesByCategory);
  }

  async loadPatientFiles() {
    try {
      const cids = await this.web3Service.getPatientDocuments(
        this.patientAddress
      );
      const uniqueCids = Array.from(new Set(cids));

      const filesWithCategory = await Promise.all(
        uniqueCids.map(async (cid: string) => {
          const parts = cid.split('/');
          const filename = parts[parts.length - 1];
          const originalName = filename.includes('-')
            ? filename.substring(0, filename.lastIndexOf('-'))
            : filename;
          const extension = originalName.split('.').pop() || '';
          const type = this.getMimeType(extension);

          const aesKey = await this.web3Service.getSharedKey(
            this.patientAddress,
            cid
          );
          const hasAccess = !!aesKey;

          const category = await this.web3Service.getDocumentCategory(cid);

          return {
            storjPath: cid,
            filename,
            type,
            hasAccess,
            category,
          };
        })
      );

      // Group files by category EXCEPT prescriptions
      this.patientFilesByCategory = {};
      filesWithCategory.forEach((file) => {
        if (file.category === 'Prescription') return; // skip for prescription section
        if (!this.patientFilesByCategory[file.category]) {
          this.patientFilesByCategory[file.category] = [];
        }
        this.patientFilesByCategory[file.category].push(file);
      });

      console.log('Files grouped by category:', this.patientFilesByCategory);
    } catch (err) {
      console.error('Failed to load patient files:', err);
    }
  }

  async loadMedicalData() {
    try {
      this.prescriptions = await this.web3Service.getPrescriptions(
        this.patientAddress
      );
      console.log('Loaded prescriptions:', this.prescriptions);

      this.labReports = await this.web3Service.getAllReports(
        this.patientAddress
      );
      console.log('Loaded lab reports:', this.labReports);
    } catch (err) {
      console.error('Failed to load medical data:', err);
    }
  }

  async requestAccess(storjPath: string) {
    try {
      await this.web3Service.requestAccess(this.patientAddress, storjPath);
      alert('Access request sent to patient');
    } catch (err) {
      console.error(err);
      alert('Failed to request access');
    }
  }

  async viewFile(file: { storjPath: string; filename: string; type: string }) {
    try {
      // 🔹 Get logged-in user's Ethereum address
      const account = await this.web3Service.getDefaultAccount();

      // 🔹 Lazy revoke if expired
      await this.web3Service.revokeIfExpired(file.storjPath, account);

      // 🔹 Fetch AES key from blockchain
      const aesKey = await this.web3Service.getSharedKey(
        this.patientAddress,
        file.storjPath
      );

      if (!aesKey) {
        alert('Access not granted or has expired. Please request permission.');
        return;
      }

      // 🔹 Fetch and decrypt the file from backend
      const response = await fetch(
        `http://localhost:3000/retrieve/${encodeURIComponent(file.filename)}`,
        { headers: { 'x-aes-key': aesKey } }
      );

      if (!response.ok)
        throw new Error(`Backend error: ${response.statusText}`);

      const decryptedBlob = await response.blob();
      const url = URL.createObjectURL(decryptedBlob);

      // 🔹 Navigate to file viewer
      this.router.navigate(['/file-viewer'], {
        state: { fileUrl: url, fileType: file.type, fileName: file.filename },
      });

      console.log('File ready:', { url, type: file.type, name: file.filename });
    } catch (err) {
      console.error('View file error:', err);
      alert('Failed to view file');
    }
  }

  goBack() {
    this.router.navigate(['/patients']);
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

  formatTimestamp(timestamp: bigint): string {
    const millis = Number(timestamp) * 1000;
    const date = new Date(millis);
    return date.toLocaleString();
  }
}
