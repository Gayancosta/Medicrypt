import { Component, OnInit } from '@angular/core';
import * as CryptoJS from 'crypto-js';
import { Web3Service } from '../../web3/web3.service';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  imports: [CommonModule, HttpClientModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
})
export class ProfileComponent implements OnInit {
  file?: File;
  currentViewFileUrl: string | null = null;
  currentViewFileType: string | null = null;

  uploadedFiles: Array<{
    storjPath: string;
    filename: string;
    type: string;
    requests: string[];
  }> = [];
  selectedCategory: string | undefined;

  constructor(
    private web3: Web3Service,
    private http: HttpClient,
    private router: Router
  ) {}
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;

    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
  }

  async ngOnInit() {
    await this.loadMyFiles();
  }

  async loadMyFiles() {
    try {
      const cids = await this.web3.getMyDocuments();
      const requests = await this.web3.getAllRequests();

      this.uploadedFiles = await Promise.all(
        cids.map(async (cid) => {
          const parts = cid.split('/');
          const filename = parts[parts.length - 1];
          const originalName = filename.substring(0, filename.lastIndexOf('-'));
          const extension = originalName.split('.').pop() || '';

          const myAddress = await this.web3.getDefaultAccount();
          const filteredRequests = requests.filter(
            (req) =>
              req.patient.toLowerCase() === myAddress.toLowerCase() &&
              req.objectKey === cid
          );

          const requesterAddresses = filteredRequests.map(
            (req) => req.requester
          );

          return {
            storjPath: cid,
            filename: filename,
            type: this.getMimeType(extension),
            requests: requesterAddresses,
          };
        })
      );

      console.log('Loaded uploaded files with requests:', this.uploadedFiles);
    } catch (err) {
      console.error('Failed to load files:', err);
    }
  }

  onFileSelected(event: any) {
    this.file = event.target.files[0];
  }

  async upload() {
    if (!this.file) return alert('Select a file first');

    const arrayBuffer = await this.file.arrayBuffer();

    const uniqueFilename = this.file.name + '-' + Date.now();

    const extension = this.file.name.split('.').pop() || '';

    this.http
      .post('http://localhost:3000/upload', arrayBuffer, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-filename': uniqueFilename,
        },
        responseType: 'json',
      })
      .subscribe(
        async (res: any) => {
          const mimeType = this.getMimeType(extension);

          this.uploadedFiles = [
            ...this.uploadedFiles,
            {
              storjPath: res.storjPath,
              filename: uniqueFilename,
              type: mimeType,
              requests: [],
            },
          ];

          console.log('Storing AES key on blockchain:', res.aesKey);
          await this.web3.storeDocumentKey(
            res.storjPath,
            res.aesKey,
            this.selectedCategory || 'Uncategorized'
          );

          alert('Upload & AES key saved on blockchain.');
        },
        (err) => {
          console.error(err);
          alert('Upload failed');
        }
      );
  }

  async grantAccess(storjPath: string, doctorAddress: string) {
    const aesKey = await this.web3.getOwnDocumentKey(storjPath);

    // Encrypt AES key with doctorAddress as shared secret (simplified)
    const encryptedKey = CryptoJS.AES.encrypt(aesKey, doctorAddress).toString();

    await this.web3.grantAccess(storjPath, doctorAddress, encryptedKey);
    alert(`Access granted to ${doctorAddress}`);
  }

  async viewFile(file: { storjPath: string; filename: string; type: string }) {
    try {
      // Get AES key from blockchain
      const aesKey = await this.web3.getOwnDocumentKey(file.storjPath);
      console.log('Retrieved AES key:', aesKey);

      // Fetch encrypted file from backend
      const encryptedData = await fetch(
        `http://localhost:3000/retrieve/${encodeURIComponent(file.filename)}`
      ).then((res) => res.arrayBuffer());

      console.log('Encrypted file data:', encryptedData);

      // Decrypt file using AES-128-CBC (CryptoJS)
      const wordArray = CryptoJS.lib.WordArray.create(
        new Uint8Array(encryptedData)
      );

      const cipherParams = CryptoJS.lib.CipherParams.create({
        ciphertext: wordArray,
      });
      const key = CryptoJS.enc.Hex.parse(aesKey);
      const iv = CryptoJS.enc.Hex.parse('00000000000000000000000000000000'); // Zero IV

      const decrypted = CryptoJS.AES.decrypt(cipherParams, key, {
        iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });

      // Convert decrypted data to Uint8Array
      const decryptedWords = decrypted.words;
      const decryptedSigBytes = decrypted.sigBytes;

      const u8 = new Uint8Array(decryptedSigBytes);
      for (let i = 0; i < decryptedSigBytes; i++) {
        u8[i] = (decryptedWords[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
      }

      const blob = new Blob([u8], { type: file.type });
      const url = URL.createObjectURL(blob);

      // Navigate to viewer
      this.router.navigate(['/file-viewer'], {
        state: { fileUrl: url, fileType: file.type, fileName: file.filename },
      });
    } catch (err) {
      console.error('View file error:', err);
      alert('Failed to view file');
    }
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
}
