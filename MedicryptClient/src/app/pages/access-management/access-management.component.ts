import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { HttpClientModule } from '@angular/common/http';
import { Web3Service } from '../../web3/web3.service';
import { UserRole } from '../../enums/user-role.enum'; // Make sure this is defined
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-access-management',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule],
  templateUrl: './access-management.component.html',
  styleUrls: ['./access-management.component.scss'],
})
export class AccessManagementComponent implements OnInit {
  loading = false;
  file?: File;

  filesWithAccess: Array<{
    storjPath: string;
    filename: string;
    type: string;
    category: string;
    requests: Array<{
      address: string;
      role: UserRole;
      name?: string;
      hasAccess?: boolean;
    }>;
  }> = [];

  selectedCategory: string = '';
  selectedAccessDuration: number = 0;

  constructor(
    private web3: Web3Service,
    private http: HttpClient,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadFileAccessInfo();
    console.log('Files with access:', this.filesWithAccess);
  }

  async loadFileAccessInfo() {
    this.loading = true;
    try {
      const cids = await this.web3.getMyDocuments();
      const allRequests = await this.web3.getAllRequests();
      const myAddress = await this.web3.getDefaultAccount();

      this.filesWithAccess = await Promise.all(
        cids.map(async (cid) => {
          const filename = cid.split('/').pop() || cid;

          const matchingRequests = allRequests.filter(
            (req) =>
              req.patient.toLowerCase() === myAddress.toLowerCase() &&
              req.objectKey === cid
          );

          const requestsWithRoles = await Promise.all(
            matchingRequests.map(async (req) => {
              const role = await this.web3.getUserRole(req.requester);
              const name = await this.web3.getUserName(req.requester);
              let hasAccess = false;
              try {
                hasAccess = await this.web3.checkAccess(cid, req.requester);
              } catch (err) {
                console.warn(`Error checking access for ${req.requester}`, err);
              }
              return {
                address: req.requester,
                role,
                name,
                hasAccess,
              };
            })
          );

          // Extract original filename (before "-timestamp")
          const originalName = filename.includes('-')
            ? filename.substring(0, filename.lastIndexOf('-'))
            : filename;
          const extension = originalName.split('.').pop() || '';

          // ✅ Fetch category from Web3 contract
          const category = await this.web3.getDocumentCategory(cid);

          return {
            storjPath: cid,
            filename,
            type: this.getMimeType(extension),
            category,
            requests: requestsWithRoles,
          };
        })
      );
    } catch (err) {
      console.error('Error loading access info:', err);
    }
    this.loading = false;
  }

  async grantAccess(
    storjPath: string,
    doctorAddress: string,
    durationInSeconds: number = 0
  ) {
    const patientAddress = await this.web3.getDefaultAccount();
    const CryptoJS = await import('crypto-js');

    // 1️⃣ Get wrapped AES key from blockchain
    const wrappedKey = await this.web3.getOwnDocumentKey(storjPath);
    if (!wrappedKey) return alert('No AES key found for this file.');

    // 2️⃣ Decrypt AES key using patient's address
    const bytes = CryptoJS.AES.decrypt(wrappedKey, patientAddress);
    const rawAesKey = bytes.toString(CryptoJS.enc.Utf8);
    if (!rawAesKey) return alert('Failed to decrypt AES key.');

    console.log('Raw AES key:', rawAesKey);

    // 3️⃣ Encrypt AES key for doctor (same as upload)
    const encryptedForDoctor = CryptoJS.AES.encrypt(
      rawAesKey,
      doctorAddress
    ).toString();

    // 4️⃣ Store encrypted key for doctor on blockchain
    await this.web3.grantAccess(
      storjPath,
      doctorAddress,
      encryptedForDoctor,
      durationInSeconds
    );

    alert(
      `Access granted to ${doctorAddress}${
        durationInSeconds > 0 ? ' for ' + durationInSeconds + ' seconds' : ''
      }`
    );
  }

  async revokeAccess(storjPath: string, userAddress: string) {
    try {
      const confirmRevoke = confirm(`Revoke access for ${userAddress}?`);
      if (!confirmRevoke) return;
      await this.web3.revokeAccess(storjPath, userAddress);
      alert(`Access revoked for ${userAddress}`);
      await this.loadFileAccessInfo(); // Refresh list
    } catch (err) {
      console.error('Failed to revoke access:', err);
      alert('Error revoking access');
    }
  }

  async viewOwnFile(file: {
    storjPath: string;
    filename: string;
    type: string;
  }) {
    try {
      // 🔹 Get wrapped AES key from blockchain
      const wrappedKey = await this.web3.getOwnDocumentKey(file.storjPath);
      const patientAddress = await this.web3.getDefaultAccount(); // current user address

      console.log('Wrapped Key:', wrappedKey);
      console.log('Patient Address:', patientAddress);

      if (!wrappedKey || !patientAddress) {
        alert('Access not granted yet. Please request permission.');
        return;
      }

      // 🔹 Ask backend to retrieve + decrypt file
      const response = await fetch(
        `http://localhost:3000/files/retrieve/${encodeURIComponent(
          file.filename
        )}`,
        {
          headers: {
            'x-wrapped-key': wrappedKey, // send wrapped key
            'x-patient-address': patientAddress, // send user address to unwrap
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Backend error: ${response.statusText}`);
      }

      // 🔹 Convert backend response to Blob
      const decryptedBlob = await response.blob();
      const url = URL.createObjectURL(decryptedBlob);

      // 🔹 Navigate to file viewer
      this.router.navigate(['/file-viewer'], {
        state: { fileUrl: url, fileType: file.type, fileName: file.filename },
      });
    } catch (err) {
      console.error('View file error:', err);
      alert('Failed to view file');
    }
  }

  onFileSelected(event: any) {
    this.file = event.target.files[0];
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
    return map[ext] || 'application/octet-stream'; // fallback generic binary type
  }

  async upload() {
    if (!this.file) return alert('Select a file first');
    if (!this.selectedCategory) return alert('Select a category first');

    const arrayBuffer = await this.file.arrayBuffer();
    const uniqueFilename = this.file.name + '-' + Date.now();

    const patientAddress = await this.web3.getDefaultAccount(); // MetaMask

    this.http
      .post('http://localhost:3000/files/upload', arrayBuffer, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-filename': uniqueFilename,
          'x-category': this.selectedCategory,
          'x-patient-address': patientAddress, // NEW: bind AES key
        },
        responseType: 'json',
      })
      .subscribe(
        async (res: any) => {
          console.log('Upload response:', res);
          await this.web3.storeDocumentKey(
            res.storjPath,
            res.wrappedKey, // patient-bound AES key
            this.selectedCategory
          );

          alert('Upload successful and key saved');
          this.loadFileAccessInfo();
        },
        (err) => {
          console.error(err);
          alert('Upload failed');
        }
      );
  }

  getAccessCountsByRole(): { [role: string]: number } {
    const counts: { [role: string]: number } = {};
    for (const file of this.filesWithAccess) {
      for (const req of file.requests) {
        const roleName = req.role;
        counts[roleName] = (counts[roleName] || 0) + 1;
      }
    }
    return counts;
  }

  goBack() {
    this.router.navigate(['/patient-dashboard']);
  }

  formatFilename(name: string): string {
    // Remove "-timestamp" if exists
    const baseName = name.includes('-')
      ? name.substring(0, name.lastIndexOf('-'))
      : name;

    // Remove extension (everything after the last ".")
    return baseName.includes('.')
      ? baseName.substring(0, baseName.lastIndexOf('.'))
      : baseName;
  }

  getRoleName(role: UserRole): string {
    return role; // role is already the string value
  }

  getActiveAccessCount(): number {
    // Count distinct users across all filesWithAccess requests
    const addresses = new Set<string>();
    for (const file of this.filesWithAccess) {
      for (const req of file.requests) {
        addresses.add(req.address.toLowerCase());
      }
    }
    return addresses.size;
  }

  getTotalPermissionsGranted(): number {
    // Sum total requests across all files
    let count = 0;
    for (const file of this.filesWithAccess) {
      count += file.requests.length;
    }
    return count;
  }
}
