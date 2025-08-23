import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Web3Service } from '../../web3/web3.service';
import { HttpClient } from '@angular/common/http';
import { HttpClientModule } from '@angular/common/http';
import * as CryptoJS from 'crypto-js';

@Component({
  standalone: true,
  selector: 'app-lab-test-manage',
  imports: [CommonModule, FormsModule, RouterModule, HttpClientModule],
  templateUrl: './lab-test-manage.component.html',
  styleUrls: ['./lab-test-manage.component.scss'],
})
export class LabTestManageComponent implements OnInit {
  requestId!: number;
  test: any = null;
  fee: number | null = null;
  file: File | null = null;
  uploading = false;
  settingFee = false;
  feeUsdt: number | null = null;
  feeEth: string = '';
  ethPrice: number = 0;
  selectedCategory: string | undefined;

  labCategories: string[] = [
    'Blood Test',
    'Urine Test',
    'X-Ray',
    'MRI',
    'CT Scan',
    'Biopsy',
    'Other',
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private web3: Web3Service
  ) {}

  async ngOnInit() {
    await this.web3.ready();
    this.requestId = Number(this.route.snapshot.paramMap.get('id'));
    await this.loadTestDetails();

    // Fetch ETH price (from API)
    await this.loadEthPrice();
  }

  async loadEthPrice() {
    try {
      const res: any = await this.http
        .get(
          'https://api.coingecko.com/api/v3/simple/price?ids=ethereum,tether&vs_currencies=usd'
        )
        .toPromise();

      // ETH price in USD
      this.ethPrice = res.ethereum.usd;
    } catch (err) {
      console.error('Failed to fetch ETH price', err);
      this.ethPrice = 0;
    }
  }

  updateEthEquivalent() {
    if (this.feeUsdt && this.ethPrice > 0) {
      const ethValue = this.feeUsdt / this.ethPrice;
      this.feeEth = ethValue.toFixed(6); // 6 decimals
    } else {
      this.feeEth = '';
    }
  }

  async loadTestDetails() {
    try {
      this.test = await this.web3.getLabRequestById(this.requestId);
      this.test.patientName = await this.web3.getUserName(this.test.patient);
      this.test.doctorName = await this.web3.getUserName(this.test.doctor);
    } catch (err) {
      console.error('Failed to load lab request details', err);
    }
  }

  async onSetFee() {
    if (!this.feeUsdt || this.feeUsdt <= 0) {
      alert('Please enter a valid fee in USDT.');
      return;
    }

    try {
      this.settingFee = true;

      // Convert USDT → ETH
      const ethValue = this.feeUsdt / this.ethPrice;

      // Convert to Wei (BN format)
      const weiValue = this.web3.toWei(ethValue.toString());

      await this.web3.setLabTestFee(this.requestId, weiValue);

      alert(`Fee set successfully (${this.feeUsdt} USDT ≈ ${ethValue} ETH).`);
      await this.loadTestDetails();
    } catch (err) {
      console.error('Error setting fee', err);
      alert('Failed to set fee.');
    } finally {
      this.settingFee = false;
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

  onFileSelected(event: any) {
    this.file = event.target.files[0];
  }

  async onUploadResult() {
    if (!this.file) return alert('Select a file first');
    if (!this.selectedCategory) return alert('Select a category first');

    try {
      this.uploading = true;
      const arrayBuffer = await this.file.arrayBuffer();
      const uniqueFilename = this.file.name + '-' + Date.now();

      const patientAddress = await this.web3.getDefaultAccount(); // Current user address

      const res: any = await this.http
        .post('http://localhost:3000/files/upload', arrayBuffer, {
          headers: {
            'Content-Type': 'application/octet-stream',
            'x-filename': uniqueFilename,
            'x-category': this.selectedCategory,
            'x-patient-address': patientAddress, // Backend binds AES key
          },
          responseType: 'json',
        })
        .toPromise();

      console.log('Upload response:', res);

      // Store document key on-chain (patient-bound key from backend)
      await this.web3.storeDocumentKey(
        res.storjPath,
        res.wrappedKey, // patient-bound AES key already encrypted
        this.selectedCategory
      );
      console.log('Document key stored, ownership assigned');

      // Optional: Grant access to another party (e.g., doctor) if needed
      // await this.web3.grantAccess(res.storjPath, doctorAddress, encryptedKeyForDoctor);

      // Update lab result record on blockchain
      await this.web3.uploadLabResult(this.requestId, res.storjPath);

      alert('File uploaded, key stored, and lab result updated successfully.');
      await this.loadTestDetails();
    } catch (err) {
      console.error(err);
      alert('Upload failed or transaction reverted');
    } finally {
      this.uploading = false;
    }
  }

  goBack() {
    this.router.navigate(['/lab-dashboard']);
  }
}
