import { Injectable } from '@angular/core';
import Web3 from 'web3';
import * as CryptoJS from 'crypto-js';

import hospitalAbi from '../../../../blockchain/build/contracts/HospitalRegistry.json';
import patientAbi from '../../../../blockchain/build/contracts/PatientRegistry.json';
import doctorAbi from '../../../../blockchain/build/contracts/DoctorRegistry.json';
import insuranceAbi from '../../../../blockchain/build/contracts/InsuranceRegistry.json';
import laboratoryAbi from '../../../../blockchain/build/contracts/LaboratoryRegistry.json';
import researcherAbi from '../../../../blockchain/build/contracts/ResearcherRegistry.json';
import DocumentAccessControlAbi from '../../../../blockchain/build/contracts/AccessControl.json';
import appointmentAccessControlAbi from '../../../../blockchain/build/contracts/AppointmentManager.json';
import doctorHospitalControlAbi from '../../../../blockchain/build/contracts/DoctorHospital.json';
import labTestAbi from '../../../../blockchain/build/contracts/LabTest.json';
import insuranceCliamsAbi from '../../../../blockchain/build/contracts/PatientInsurance.json';
import PrescriptionResearchAbi from '../../../../blockchain/build/contracts/PrescriptionResearch.json';

import { environment } from './config';
import { UserRole } from '../enums/user-role.enum';

@Injectable({ providedIn: 'root' })
export class Web3Service {
  private web3!: Web3;
  private accounts: string[] = [];
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  private hospitalContract!: any;
  private patientContract!: any;
  private doctorContract!: any;
  private insuranceContract!: any;
  private laboratoryContract!: any;
  private researcherContract!: any;
  private accessControlContract!: any;
  private appointmentControlContract!: any;
  private doctorHospitalContract!: any;
  private labTestContract!: any;
  private insuranceClaimsContract!: any;
  private prescriptionResearchContract!: any;

  constructor() {
    this.initPromise = this.initWeb3();
  }

  private async initWeb3(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if ((window as any).ethereum) {
      this.web3 = new Web3((window as any).ethereum);
      this.accounts = await this.web3.eth.getAccounts();
      if (!this.accounts.length) {
        this.accounts = await (window as any).ethereum.request({
          method: 'eth_requestAccounts',
        });
      }
      (window as any).ethereum.on('accountsChanged', (accounts: string[]) => {
        console.log('MetaMask account changed:', accounts);
        this.accounts = accounts;
      });
    } else {
      this.web3 = new Web3('http://127.0.0.1:8545');
      this.accounts = await this.web3.eth.getAccounts();
    }

    console.log('Web3 connected:', !!this.web3);
    console.log('Connected accounts:', this.accounts);
    const networkId = await this.web3.eth.net.getId();
    console.log('Network ID:', networkId);

    this.hospitalContract = new this.web3.eth.Contract(
      hospitalAbi.abi,
      environment.hospitalContractAddress
    );
    this.patientContract = new this.web3.eth.Contract(
      patientAbi.abi,
      environment.patientContractAddress
    );
    this.doctorContract = new this.web3.eth.Contract(
      doctorAbi.abi,
      environment.doctorContractAddress
    );
    this.insuranceContract = new this.web3.eth.Contract(
      insuranceAbi.abi,
      environment.insuranceContractAddress
    );
    this.laboratoryContract = new this.web3.eth.Contract(
      laboratoryAbi.abi,
      environment.laboratoryContractAddress
    );
    this.researcherContract = new this.web3.eth.Contract(
      researcherAbi.abi,
      environment.researcherContractAddress
    );
    this.accessControlContract = new this.web3.eth.Contract(
      DocumentAccessControlAbi.abi,
      environment.accessControlContractAddress
    );
    this.appointmentControlContract = new this.web3.eth.Contract(
      appointmentAccessControlAbi.abi,
      environment.appointmentControlContractAddress
    );
    this.doctorHospitalContract = new this.web3.eth.Contract(
      doctorHospitalControlAbi.abi,
      environment.doctorHospitalContractAddress
    );
    this.labTestContract = new this.web3.eth.Contract(
      labTestAbi.abi,
      environment.labTestContractAddress
    );
    this.insuranceClaimsContract = new this.web3.eth.Contract(
      insuranceCliamsAbi.abi,
      environment.insuranceClaimsContractAddress
    );
    this.prescriptionResearchContract = new this.web3.eth.Contract(
      PrescriptionResearchAbi.abi,
      environment.prescriptionResearch
    );
  }

  getWeb3Instance(): Web3 {
    return this.web3;
  }

  toWei(eth: string) {
    return this.web3.utils.toWei(eth, 'ether');
  }

  async updatePatientProfile(
    firstName: string,
    lastName: string,
    gender: string,
    dob: string,
    bloodGroup: string,
    weight: number,
    height: number,
    patientAddress: string,
    phone: string,
    email: string
  ) {
    const contract = await this.patientContract;
    const fromAccount = await this.getDefaultAccount();

    await contract.methods
      .updatePatientProfile(
        firstName,
        lastName,
        gender,
        dob,
        bloodGroup,
        weight,
        height,
        patientAddress,
        phone,
        email
      )
      .send({ from: fromAccount });
  }

  async addEmergencyContact(contact: {
    name: string;
    phone: string;
    relationship: string;
  }) {
    const contract = await this.patientContract;
    const account = await this.getDefaultAccount();

    return await contract.methods
      .addEmergencyContact(contact.name, contact.phone, contact.relationship)
      .send({ from: account });
  }
  async getEmergencyContact(patientAddress: string) {
    const contract = await this.patientContract;
    const data = await contract.methods
      .getEmergencyContact(patientAddress)
      .call();

    console.log('Emergency contact raw:', data);

    // Validate keys exist
    if (
      !data ||
      typeof data !== 'object' ||
      !('name' in data) ||
      !('phone' in data) ||
      !('relationship' in data)
    ) {
      throw new Error('Invalid emergency contact data returned from contract.');
    }

    const name = data.name;
    const phone = data.phone;
    const relationship = data.relationship;

    return { name, phone, relationship };
  }

  public getDefaultAccount(): string {
    return this.accounts[0];
  }

  async getOwnDocumentKey(cid: string): Promise<string> {
    await this.ready();

    try {
      const encryptedKey = await this.accessControlContract.methods
        .getOwnDocumentKey(cid)
        .call({ from: this.accounts[0] });

      return encryptedKey; // This is the AES key encrypted for caller
    } catch (err) {
      console.error('getOwnDocumentKey error:', err);
      throw err;
    }
  }
  async getMyDocuments(): Promise<string[]> {
    await this.ready();
    return await this.accessControlContract.methods
      .getMyDocuments()
      .call({ from: this.accounts[0] });
  }

  async storeDocumentKey(
    storjPath: string,
    aesKey: string,
    category: string
  ): Promise<void> {
    await this.ready();
    return this.accessControlContract.methods
      .storeDocumentKey(storjPath, aesKey, category) // ✅ add category in smart contract
      .send({ from: this.accounts[0] });
  }

  async getDocumentCategory(objectKey: string): Promise<string> {
    await this.ready();

    try {
      const category: string = await this.accessControlContract.methods
        .getDocumentCategory(objectKey)
        .call({ from: this.accounts[0] });

      return category;
    } catch (err) {
      console.error('getDocumentCategory error:', err);
      return 'Uncategorized';
    }
  }

  async grantAccess(
    cid: string,
    granteeAddress: string,
    encryptedAesKeyForGrantee: string,
    durationInSeconds: number = 0
  ): Promise<void> {
    await this.ready();

    try {
      console.log('Granting access to:', granteeAddress);
      console.log('Encrypted AES key for grantee:', encryptedAesKeyForGrantee);
      if (durationInSeconds > 0) {
        console.log(`Access duration (seconds): ${durationInSeconds}`);
      }

      await this.accessControlContract.methods
        .grantAccess(
          cid,
          granteeAddress,
          encryptedAesKeyForGrantee,
          durationInSeconds
        )
        .send({ from: this.accounts[0] });

      console.log('Access granted successfully');
    } catch (err) {
      console.error('grantAccess error:', err);
      throw err;
    }
  }

  async revokeAccess(objectKey: string, grantee: string): Promise<void> {
    await this.ready(); // make sure Web3 + contract initialized
    try {
      const account = await this.getDefaultAccount();
      await this.accessControlContract.methods
        .revokeAccess(objectKey, grantee)
        .send({ from: account });
      console.log(`Access revoked for ${grantee} on ${objectKey}`);
    } catch (err) {
      console.error('Error revoking access:', err);
      throw err;
    }
  }

  async getPatientDocuments(patientAddress: string): Promise<string[]> {
    return await this.accessControlContract.methods
      .getUserUploadedKeys(patientAddress)
      .call();
  }

  async getSharedKey(
    patientAddress: string,
    storjPath: string
  ): Promise<string | null> {
    const doctorAddress = await this.getDefaultAccount();

    const encryptedKey: string = await this.accessControlContract.methods
      .sharedKeys(storjPath, doctorAddress)
      .call();
    if (!encryptedKey) return null;

    console.log('encryptedKey AES key (doctor):', encryptedKey);
    return encryptedKey; // hex string
  }

  /**
   * On-chain access request
   */
  async requestAccess(
    patientAddress: string,
    storjPath: string
  ): Promise<void> {
    await this.ready();
    await this.accessControlContract.methods
      .requestAccess(patientAddress, storjPath)
      .send({ from: this.accounts[0] });

    console.log(
      `Access request sent to patient ${patientAddress} for ${storjPath}`
    );
  }

  async revokeIfExpired(
    objectKey: string,
    patientAddress: string
  ): Promise<void> {
    await this.ready(); // ensure web3 & contract are ready

    const account = await this.getDefaultAccount();
    console.log(`Checking revocation for ${objectKey} by ${account}`);
    try {
      // Call the contract function that revokes expired access
      await this.accessControlContract.methods
        .revokeIfExpired(objectKey, patientAddress)
        .send({ from: account });

      console.log(`Checked and revoked expired access for ${objectKey}`);
    } catch (err) {
      console.error('revokeIfExpired error:', err);
      throw err;
    }
  }

  /**
   * Get pending requests for a specific file you uploaded
   */
  async getAccessRequests(storjPath: string): Promise<string[]> {
    await this.ready();
    console.log(this.accounts[0], storjPath);
    return await this.accessControlContract.methods
      .getAccessRequests(this.accounts[0], storjPath)
      .call();
  }

  /**
   * Clear access request after granting or rejecting
   */
  async clearAccessRequest(
    storjPath: string,
    requester: string
  ): Promise<void> {
    await this.ready();
    await this.accessControlContract.methods
      .clearAccessRequest(this.accounts[0], storjPath, requester)
      .send({ from: this.accounts[0] });

    console.log(`Cleared request from ${requester} for ${storjPath}`);
  }

  async getAllRequests(): Promise<
    Array<{ patient: string; objectKey: string; requester: string }>
  > {
    await this.ready();

    const result = await this.accessControlContract.methods
      .getAllRequests()
      .call();

    // Normalize result (remove numeric keys)
    return result.map((r: any) => ({
      patient: r.patient,
      objectKey: r.objectKey,
      requester: r.requester,
    }));
  }

  async checkAccess(objectKey: string, grantee: string): Promise<boolean> {
    await this.ready();
    return await this.accessControlContract.methods
      .hasAccess(objectKey, grantee)
      .call();
  }

  // ---------- REGISTER METHODS ------------

  async registerHospital(data: any): Promise<any> {
    await this.ready();
    return this.hospitalContract.methods
      .registerHospital(
        data.name,
        data.regNumber,
        data.hospitalType,
        data.branch,
        data.addressInfo,
        data.email,
        data.phone,
        data.website,
        data.password
      )
      .send({ from: this.accounts[0] });
  }

  async registerPatient(data: any): Promise<any> {
    await this.ready();
    return this.patientContract.methods
      .registerPatient(
        data.title,
        data.firstName,
        data.lastName,
        data.gender,
        data.dob,
        data.bloodGroup,
        data.weight,
        data.height,
        data.nic,
        data.patientAddress,
        data.phone,
        data.email,
        data.emergencyContact,
        data.password
      )
      .send({ from: this.accounts[0] });
  }

  async registerDoctor(data: any): Promise<any> {
    await this.ready();
    return this.doctorContract.methods
      .registerDoctor(
        data.title,
        data.firstName,
        data.lastName,
        data.hospitalName,
        data.registrationNumber,
        data.gender,
        data.nic,
        data.addressInfo,
        data.phone,
        data.email,
        data.specialization,
        data.password
      )
      .send({ from: this.accounts[0] });
  }

  async registerInsurance(data: any): Promise<any> {
    await this.ready();
    console.log('Registering insurance with data:', data);
    return this.insuranceContract.methods
      .registerInsurance(
        data.insuranceName,
        data.title,
        data.firstName,
        data.lastName,
        data.registrationNumber,
        data.insuranceType,
        data.addressInfo, // 7
        data.phone, // 8 ✅ now correct
        data.email, // 9 ✅ now correct
        data.branch, // 10
        data.insuranceCover, // 11
        data.password // 12
      )
      .send({ from: this.accounts[0] });
  }

  async registerLaboratory(data: any): Promise<any> {
    await this.ready();
    return this.laboratoryContract.methods
      .registerLaboratory(
        data.photo,
        data.labName,
        data.title,
        data.firstName,
        data.lastName,
        data.registrationNumber,
        data.referredHospital,
        data.addressInfo,
        data.email,
        data.phone,
        data.branch,
        data.website,
        data.password
      )
      .send({ from: this.accounts[0] });
  }

  async registerResearcher(data: any): Promise<any> {
    await this.ready();
    return this.researcherContract.methods
      .registerResearcher(
        data.photo,
        data.instituteName,
        data.title,
        data.firstName,
        data.lastName,
        data.destination,
        data.gender,
        data.nic,
        data.addressInfo,
        data.email,
        data.phone,
        data.educationQualification,
        data.password
      )
      .send({ from: this.accounts[0] });
  }

  // --------- LOGIN METHODS -----------

  async loginHospital(email: string, password: string): Promise<boolean> {
    await this.ready();
    try {
      return await this.hospitalContract.methods
        .loginHospital(email, password)
        .call({ from: this.accounts[0] });
    } catch (e) {
      console.error('Hospital login error:', e);
      return false;
    }
  }

  async loginPatient(email: string, password: string): Promise<boolean> {
    await this.ready();
    try {
      return await this.patientContract.methods
        .loginPatient(email, password)
        .call({ from: this.accounts[0] });
    } catch (e) {
      console.error('Patient login error:', e);
      return false;
    }
  }

  async loginDoctor(email: string, password: string): Promise<boolean> {
    await this.ready();
    try {
      return await this.doctorContract.methods
        .loginDoctor(email, password)
        .call({ from: this.accounts[0] });
    } catch (e) {
      console.error('Doctor login error:', e);
      return false;
    }
  }

  async loginInsurance(email: string, password: string): Promise<boolean> {
    await this.ready();
    try {
      return await this.insuranceContract.methods
        .loginInsurance(email, password)
        .call({ from: this.accounts[0] });
    } catch (e) {
      console.error('Insurance login error:', e);
      return false;
    }
  }

  async loginLaboratory(email: string, password: string): Promise<boolean> {
    await this.ready();
    try {
      return await this.laboratoryContract.methods
        .loginLaboratory(email, password)
        .call({ from: this.accounts[0] });
    } catch (e) {
      console.error('Laboratory login error:', e);
      return false;
    }
  }

  async loginResearcher(email: string, password: string): Promise<boolean> {
    await this.ready();
    try {
      return await this.researcherContract.methods
        .loginResearcher(email, password)
        .call({ from: this.accounts[0] });
    } catch (e) {
      console.error('Researcher login error:', e);
      return false;
    }
  }
  // ---------- FETCH USERNAME ------------

  async getUserName(address: string): Promise<string> {
    await this.ready();

    // First get the user role for this address
    const role: UserRole = await this.getUserRole(address);

    try {
      switch (role) {
        case UserRole.Hospital: {
          const h = await this.getHospitalByAddress(address);
          return h.name || 'Hospital';
        }
        case UserRole.Patient: {
          const p = await this.getPatientByAddress(address);
          // Construct full name
          const fullName = [p.title, p.firstName, p.lastName]
            .filter(Boolean)
            .join(' ');
          return fullName || 'Patient';
        }
        case UserRole.Doctor: {
          const d = await this.getDoctorByAddress(address);
          const fullName = [d.title, d.firstName, d.lastName]
            .filter(Boolean)
            .join(' ');
          return fullName || 'Doctor';
        }
        case UserRole.Insurance: {
          const i = await this.getInsuranceByAddress(address);
          const fullName = [i.title, i.firstName, i.lastName]
            .filter(Boolean)
            .join(' ');
          return fullName || i.insuranceName || 'Insurance';
        }
        case UserRole.Laboratory: {
          const l = await this.getLaboratoryByAddress(address);
          const fullName = [l.title, l.firstName, l.lastName]
            .filter(Boolean)
            .join(' ');
          return fullName || l.labName || 'Laboratory';
        }
        case UserRole.Researcher: {
          const r = await this.getResearcherByAddress(address);
          const fullName = [r.title, r.firstName, r.lastName]
            .filter(Boolean)
            .join(' ');
          return fullName || r.instituteName || 'Researcher';
        }
        default:
          return 'Unknown User';
      }
    } catch (err) {
      console.error('Error fetching user name:', err);
      return 'Unknown User';
    }
  }

  // ---------- FETCH USER BY ADDRESS ------------

  async getHospitalByAddress(address: string): Promise<any> {
    await this.ready();
    const h = await this.hospitalContract.methods
      .getHospitalByAddress(address)
      .call();
    return {
      name: h[0],
      regNumber: h[1],
      hospitalType: h[2],
      addressInfo: h[3],
      email: h[4],
      phone: h[5],
      branch: h[6],
      website: h[7],
      isRegistered: h[8],
    };
  }

  async getPatientByAddress(address: string): Promise<any> {
    await this.ready();
    const p = await this.patientContract.methods
      .getPatientByAddress(address)
      .call();
    return {
      title: p[0],
      firstName: p[1],
      lastName: p[2],
      gender: p[3],
      dob: p[4],
      bloodGroup: p[5],
      weight: p[6],
      height: p[7],
      nic: p[8],
      patientAddress: p[9],
      phone: p[10],
      email: p[11],
      emergencyContact: p[12],
      isRegistered: p[13],
    };
  }

  async getDoctorByAddress(address: string): Promise<any> {
    await this.ready();
    const d = await this.doctorContract.methods
      .getDoctorByAddress(address)
      .call();
    return {
      title: d[0],
      firstName: d[1],
      lastName: d[2],
      hospitalName: d[3],
      registrationNumber: d[4],
      gender: d[5],
      nic: d[6],
      addressInfo: d[7],
      email: d[8],
      phone: d[9],
      specialization: d[10],
      isRegistered: d[11],
    };
  }

  async getInsuranceByAddress(address: string): Promise<any> {
    await this.ready();
    const i = await this.insuranceContract.methods
      .getInsuranceByAddress(address)
      .call();
    return {
      insuranceName: i[0],
      title: i[1],
      firstName: i[2],
      lastName: i[3],
      registrationNumber: i[4],
      insuranceType: i[5],
      addressInfo: i[6],
      phone: i[7],
      email: i[8],
      branch: i[9],
      cover: i[10],
      isRegistered: i[11],
    };
  }

  async getLaboratoryByAddress(address: string): Promise<any> {
    await this.ready();
    const l = await this.laboratoryContract.methods
      .getLaboratoryByAddress(address)
      .call();
    return {
      photo: l[0],
      labName: l[1],
      title: l[2],
      firstName: l[3],
      lastName: l[4],
      registrationNumber: l[5],
      referredHospital: l[6],
      addressInfo: l[7],
      email: l[8],
      phone: l[9],
      branch: l[10],
      website: l[11],
      isRegistered: l[12],
    };
  }

  async getResearcherByAddress(address: string): Promise<any> {
    await this.ready();
    const r = await this.researcherContract.methods
      .getResearcherByAddress(address)
      .call();
    return {
      photo: r[0],
      instituteName: r[1],
      title: r[2],
      firstName: r[3],
      lastName: r[4],
      destination: r[5],
      gender: r[6],
      nic: r[7],
      addressInfo: r[8],
      email: r[9],
      phone: r[10],
      educationQualification: r[11],
      isRegistered: r[12],
    };
  }

  // ----------- ROLE DETECTION -------------

  async getUserRole(address: string): Promise<UserRole> {
    await this.ready();

    try {
      const isHospital = await this.hospitalContract.methods
        .isHospitalRegistered(address)
        .call();
      if (isHospital) return UserRole.Hospital;

      const isDoctor = await this.doctorContract.methods
        .isDoctorRegistered(address)
        .call();
      if (isDoctor) return UserRole.Doctor;

      const isPatient = await this.patientContract.methods
        .isPatientRegistered(address)
        .call();
      if (isPatient) return UserRole.Patient;

      const isInsurance = await this.insuranceContract.methods
        .isInsuranceRegistered(address)
        .call();
      if (isInsurance) return UserRole.Insurance;

      const isLaboratory = await this.laboratoryContract.methods
        .isLaboratoryRegistered(address)
        .call();
      if (isLaboratory) return UserRole.Laboratory;

      const isResearcher = await this.researcherContract.methods
        .isResearcherRegistered(address)
        .call();
      if (isResearcher) return UserRole.Researcher;
    } catch (e) {
      console.error('Role detection error:', e);
    }

    return UserRole.Unknown;
  }
  // Inside Web3Service class

  // Get contract instance by user role
  public getContractByRole(role: UserRole): any {
    switch (role) {
      case UserRole.Hospital:
        return this.hospitalContract;
      case UserRole.Patient:
        return this.patientContract;
      case UserRole.Doctor:
        return this.doctorContract;
      case UserRole.Insurance:
        return this.insuranceContract;
      case UserRole.Laboratory:
        return this.laboratoryContract;
      case UserRole.Researcher:
        return this.researcherContract;
      default:
        throw new Error(`Unknown user role: ${role}`);
    }
  }

  // Fetch all registered entities by role

  async getAllHospitals(): Promise<any[]> {
    await this.ready();
    const addresses: string[] = await this.hospitalContract.methods
      .getAllHospitals()
      .call();

    const hospitals = [];
    for (const addr of addresses) {
      const hospitalData = await this.hospitalContract.methods
        .getHospitalByAddress(addr)
        .call();
      hospitals.push({
        address: addr,
        name: hospitalData[0],
        regNumber: hospitalData[1],
        hospitalType: hospitalData[2],
        addressInfo: hospitalData[3],
        email: hospitalData[4],
        phone: hospitalData[5],
        branch: hospitalData[6],
        website: hospitalData[7],
        isRegistered: hospitalData[8],
      });
    }

    return hospitals;
  }

  async getAllPatients(): Promise<any[]> {
    const addresses: string[] = await this.patientContract.methods
      .getAllPatients()
      .call();

    const patients = [];

    for (const addr of addresses) {
      const patientData = await this.patientContract.methods
        .getPatientByAddress(addr)
        .call();

      patients.push({
        address: addr,
        title: patientData[0],
        firstName: patientData[1],
        lastName: patientData[2],
        gender: patientData[3],
        dob: patientData[4],
        bloodGroup: patientData[5],
        weight: Number(patientData[6]),
        height: Number(patientData[7]),
        nic: patientData[8],
        patientAddress: patientData[9],
        phone: patientData[10],
        email: patientData[11],
        emergencyContact: patientData[12],
        isRegistered: patientData[13],
      });
    }

    return patients;
  }

  async getAllDoctors(): Promise<any[]> {
    await this.ready();
    const addresses: string[] = await this.doctorContract.methods
      .getAllDoctors()
      .call();

    const doctors = [];
    for (const addr of addresses) {
      const doctorData = await this.doctorContract.methods
        .getDoctorByAddress(addr)
        .call();
      doctors.push({
        address: addr,
        title: doctorData[0],
        firstName: doctorData[1],
        lastName: doctorData[2],
        hospitalName: doctorData[3],
        registrationNumber: doctorData[4],
        gender: doctorData[5],
        nic: doctorData[6],
        addressInfo: doctorData[7],
        phone: doctorData[8],
        email: doctorData[9],
        specialization: doctorData[10],
        isRegistered: doctorData[11],
      });
    }

    return doctors;
  }

  async getAllInsurances(): Promise<any[]> {
    await this.ready();
    const addresses: string[] = await this.insuranceContract.methods
      .getAllInsurances()
      .call();

    const insurances = [];
    for (const addr of addresses) {
      const insuranceData = await this.insuranceContract.methods
        .getInsuranceByAddress(addr)
        .call();
      insurances.push({
        address: addr,
        insuranceName: insuranceData[0],
        title: insuranceData[1],
        firstName: insuranceData[2],
        lastName: insuranceData[3],
        registrationNumber: insuranceData[4],
        insuranceType: insuranceData[5],
        addressInfo: insuranceData[6],
        email: insuranceData[7],
        phone: insuranceData[8],
        branch: insuranceData[9],
        insuranceCover: insuranceData[10],
        isRegistered: insuranceData[11],
      });
    }

    return insurances;
  }

  async getAllLaboratories(): Promise<any[]> {
    await this.ready();
    const addresses: string[] = await this.laboratoryContract.methods
      .getAllLaboratories()
      .call();

    const labs = [];
    for (const addr of addresses) {
      const labData = await this.laboratoryContract.methods
        .getLaboratoryByAddress(addr)
        .call();
      labs.push({
        address: addr,
        photo: labData[0],
        labName: labData[1],
        title: labData[2],
        firstName: labData[3],
        lastName: labData[4],
        registrationNumber: labData[5],
        referredHospital: labData[6],
        addressInfo: labData[7],
        email: labData[8],
        phone: labData[9],
        branch: labData[10],
        website: labData[11],
        isRegistered: labData[12],
      });
    }

    return labs;
  }

  async getAllResearchers(): Promise<any[]> {
    await this.ready();
    const addresses: string[] = await this.researcherContract.methods
      .getAllResearchers()
      .call();

    const researchers = [];
    for (const addr of addresses) {
      const researcherData = await this.researcherContract.methods
        .getResearcherByAddress(addr)
        .call();
      researchers.push({
        address: addr,
        photo: researcherData[0],
        instituteName: researcherData[1],
        title: researcherData[2],
        firstName: researcherData[3],
        lastName: researcherData[4],
        destination: researcherData[5],
        gender: researcherData[6],
        nic: researcherData[7],
        addressInfo: researcherData[8],
        email: researcherData[9],
        phone: researcherData[10],
        educationQualification: researcherData[11],
        isRegistered: researcherData[12],
      });
    }

    return researchers;
  }

  // Don't forget to keep your ready() method to await initPromise

  public async ready(): Promise<void> {
    if (this.initPromise) {
      await this.initPromise;
    }
  }

  // Update Lab Profile
  async updateLabProfile(
    photo: string,
    labName: string,
    title: string,
    firstName: string,
    lastName: string,
    registrationNumber: string,
    referredHospital: string,
    addressInfo: string,
    email: string,
    phone: string,
    branch: string,
    website: string
  ) {
    try {
      const contract = await this.laboratoryContract;
      const accounts = await this.web3.eth.getAccounts();

      await contract.methods
        .updateLaboratoryProfile(
          photo,
          labName,
          title,
          firstName,
          lastName,
          registrationNumber,
          referredHospital,
          addressInfo,
          email,
          phone,
          branch,
          website
        )
        .send({ from: accounts[0] });

      console.log('Lab profile updated successfully');
    } catch (err) {
      console.error('Error updating lab profile:', err);
      throw err;
    }
  }

  // Update Insurance Profile
  async updateInsuranceProfile(
    insuranceName: string,
    insuranceType: string,
    cover: string,
    branch: string,
    registrationNumber: string,
    email: string,
    phone: string,
    addressInfo: string,
    title: string,
    firstName: string,
    lastName: string
  ): Promise<void> {
    try {
      const accounts = await this.web3.eth.getAccounts();
      await this.insuranceContract.methods
        .updateInsuranceProfile(
          insuranceName,
          insuranceType,
          cover,
          branch,
          registrationNumber,
          email,
          phone,
          addressInfo,
          title,
          firstName,
          lastName
        )
        .send({ from: accounts[0] });
      console.log('Insurance profile updated successfully');
    } catch (err) {
      console.error('Error updating insurance profile:', err);
      throw err;
    }
  }

  // ---------- APPOINTMENTS ------------

  async createAppointment(
    doctorAddress: string,
    hospitalAddress: string, // NEW param
    date: string,
    time: string,
    reason: string
  ): Promise<void> {
    await this.ready();
    const from = await this.getDefaultAccount();
    console.log(hospitalAddress);
    await this.appointmentControlContract.methods
      .createAppointment(doctorAddress, hospitalAddress, date, time, reason)
      .send({ from });
  }

  async getAppointmentsByPatient(patientAddress: string): Promise<any[]> {
    await this.ready();

    const ids: string[] = await this.appointmentControlContract.methods
      .getAppointmentIdsByPatient(patientAddress)
      .call();

    const appointments = await Promise.all(
      ids.map(async (id) => {
        const a = await this.appointmentControlContract.methods
          .appointments(id)
          .call();
        return {
          id,
          patient: a.patient,
          doctor: a.doctor,
          hospital: a.hospital, // NEW hospital field
          date: a.date,
          time: a.time,
          reason: a.reason,
          status: Number(a.status),
          isCanceled: a.isCanceled,
        };
      })
    );

    return appointments;
  }

  async getAppointmentsForDoctor(): Promise<any[]> {
    await this.ready();
    const doctorAddress = await this.getDefaultAccount();

    const response = await this.appointmentControlContract.methods
      .getAppointmentsByDoctor(doctorAddress)
      .call();

    const ids = response[0];
    const appointments = response[1];

    return appointments
      .map((a: any, index: number) => ({
        id: ids[index],
        patient: a.patient,
        doctor: a.doctor,
        hospital: a.hospital,
        date: a.date,
        time: a.time,
        reason: a.reason,
        status: Number(a.status),
        isCanceled: a.isCanceled,
      }))
      .filter((appt: any) => !appt.isCanceled);
  }

  async respondToAppointment(
    appointmentId: string,
    accept: boolean
  ): Promise<void> {
    await this.ready();
    const from = await this.getDefaultAccount();
    await this.appointmentControlContract.methods
      .respondToAppointment(appointmentId, accept)
      .send({ from });
  }

  async cancelAppointment(appointmentId: string): Promise<void> {
    await this.ready();
    const from = await this.getDefaultAccount();
    await this.appointmentControlContract.methods
      .cancelAppointment(appointmentId)
      .send({ from });
  }

  // Lab results for this doctor
  async getLabResultsForDoctor(): Promise<any[]> {
    await this.ready();
    const doctorAddr = await this.getDefaultAccount();
    const labs = await this.appointmentControlContract.methods // change to laboratoryContract if needed
      .getLabResultsByDoctor(doctorAddr)
      .call();

    return labs.map((lab: any) => ({
      id: lab.id,
      patientAddress: lab.patient,
      patientName: lab.patientName,
      details: lab.details,
      date: lab.date,
    }));
  }

  // Get upcoming appointments for this doctor
  async getUpcomingAppointmentsForDoctor(): Promise<any[]> {
    await this.ready();
    const doctorAddr = await this.getDefaultAccount();
    const upcoming = await this.appointmentControlContract.methods
      .getUpcomingAppointments(doctorAddr)
      .call();

    return upcoming.map((appt: any) => ({
      id: appt.id,
      patientAddress: appt.patient,
      patientName: appt.patientName,
      date: appt.date,
      time: appt.time,
      reason: appt.reason,
      status: appt.status,
    }));
  }

  // Get patients associated with this doctor
  async getPatientsByDoctor(doctorAddress: string): Promise<any[]> {
    const contract = await this.appointmentControlContract;

    // Get the array of patient Ethereum addresses
    const patientAddresses = await contract.methods
      .getPatientsByDoctor(doctorAddress)
      .call();

    // Map each address to its full patient object and include the address
    const patients = await Promise.all(
      patientAddresses.map(async (addr: string) => {
        const profile = await this.getPatientByAddress(addr);
        return {
          ...profile,
          address: addr, // ✅ include Ethereum address for routing etc.
        };
      })
    );

    return patients;
  }

  async getDoctorHospitalRequests(): Promise<
    { hospital: string; status: string }[]
  > {
    const contract = await this.doctorHospitalContract;
    const doctorAddress = await this.getDefaultAccount();
    const allHospitals = await this.getAllHospitals();

    const result: { hospital: string; status: string }[] = [];

    for (const hosp of allHospitals) {
      const requests = await contract.methods
        .getRequestsForHospital(hosp.address)
        .call();
      const myRequest = requests.find((r: any) => r.doctor === doctorAddress);
      if (myRequest) {
        result.push({ hospital: hosp.address, status: myRequest.status });
      }
    }

    return result;
  }

  async requestToWork(hospitalAddress: string) {
    const contract = await this.doctorHospitalContract;
    return contract.methods
      .requestToWork(hospitalAddress)
      .send({ from: await this.getDefaultAccount() });
  }

  async getMyHospitals(): Promise<string[]> {
    const contract = await this.doctorHospitalContract;
    const account = await this.getDefaultAccount(); // Get current user address (doctor)

    // Call the contract's getMyHospitals method which returns an array of hospital addresses
    const hospitalAddresses: string[] = await contract.methods
      .getMyHospitals()
      .call({ from: account });

    return hospitalAddresses;
  }

  async getMyRequests(): Promise<{ doctor: string; status: number }[]> {
    await this.ready();
    const requests = await this.doctorHospitalContract.methods
      .getMyRequests()
      .call({ from: this.getDefaultAccount() }); // hospital address as caller

    // requests is an array of structs with doctor and status (enum)
    return requests;
  }

  async respondToRequest(
    doctorAddress: string,
    approve: boolean
  ): Promise<void> {
    await this.ready();
    return this.doctorHospitalContract.methods
      .respondToRequest(doctorAddress, approve)
      .send({ from: this.getDefaultAccount() });
  }

  async leaveWork(hospitalAddress: string): Promise<void> {
    await this.ready();
    return this.doctorHospitalContract.methods
      .leaveWork(hospitalAddress)
      .send({ from: this.getDefaultAccount() });
  }

  async getApprovedHospitalsForDoctor(
    doctorAddress: string
  ): Promise<string[]> {
    const contract = await this.doctorHospitalContract;
    return contract.methods
      .getApprovedHospitalsForDoctor(doctorAddress)
      .call({ from: await this.getDefaultAccount() });
  }

  // Remove an approved doctor from the hospital
  async removeDoctor(doctorAddress: string): Promise<void> {
    await this.ready();
    try {
      const accounts = await this.web3.eth.getAccounts();
      const hospital = accounts[0];

      await this.doctorHospitalContract.methods
        .removeDoctor(doctorAddress)
        .send({ from: hospital });
    } catch (err) {
      console.error('removeDoctor error:', err);
      throw err;
    }
  }

  // web3.service.ts
  async getPatientLabRecommendations(patientAddress: string): Promise<any[]> {
    await this.ready();
    const total = await this.labTestContract.methods
      .getRecommendationCount()
      .call();
    console.log('Total recommendations:', total);
    const recommendations: any[] = [];

    for (let i = 0; i < total; i++) {
      const rec = await this.labTestContract.methods.recommendations(i).call();
      if (rec.patient.toLowerCase() === patientAddress.toLowerCase()) {
        const doctorName = await this.getUserName(rec.doctor);
        recommendations.push({
          id: `rec-${i}`,
          type: 'DOCTOR_LAB_RECOMMENDATION',
          from: { name: doctorName, address: rec.doctor },
          details: rec.details,
          timestamp: new Date(Number(rec.timestamp) * 1000),
        });
      }
    }

    return recommendations;
  }

  //  Get pending lab tests for this lab
  async getPendingLabTests(labAddress: string): Promise<any[]> {
    await this.ready();
    try {
      const tests = await this.labTestContract.methods
        .getPendingTests(labAddress)
        .call();
      console.log('Pending tests:', tests);
      return await Promise.all(
        tests.map(async (t: any) => ({
          id: t.id,
          patient: t.patient,
          patientName: await this.getUserName(t.patient),
          testName: t.details,
          requestedAt: t.doctor,
          doctorName: await this.getUserName(t.doctor),
        }))
      );
    } catch (err) {
      console.error('Error fetching pending tests', err);
      return [];
    }
  }

  //  Get ready-to-deliver lab results
  async getReadyLabResults(labAddress: string): Promise<any[]> {
    await this.ready();
    try {
      const results = await this.labTestContract.methods
        .getReadyResults(labAddress)
        .call();

      return await Promise.all(
        results.map(async (r: any) => ({
          id: r.id,
          patient: r.patient,
          patientName: await this.getUserName(r.patient),
          testName: r.testName,
          completedAt: r.completedAt,
        }))
      );
    } catch (err) {
      console.error('Error fetching ready results', err);
      return [];
    }
  }

  //  Get patients who have used this lab
  // Get patients associated with this lab
  async getPatientsByLab(labAddress: string): Promise<any[]> {
    await this.ready();
    try {
      const contract = await this.labTestContract;

      // Get the array of patient Ethereum addresses
      const patientAddresses = await contract.methods
        .getPatientsByLab(labAddress)
        .call();

      // Map each address to its full patient object and include the address
      const patients = await Promise.all(
        patientAddresses.map(async (addr: string) => {
          const profile = await this.getPatientByAddress(addr);
          return {
            ...profile,
            address: addr, // ✅ include Ethereum address
          };
        })
      );

      return patients;
    } catch (err) {
      console.error('Error fetching patients by lab', err);
      return [];
    }
  }

  // Fetch all lab test requests assigned to a lab
  async getLabRequests(labAddress: string): Promise<any[]> {
    if (!this.labTestContract) throw new Error('Contract not initialized');
    if (!labAddress) throw new Error('Invalid lab address');

    try {
      const requests = await this.labTestContract.methods
        .getAllRequestsByLab(labAddress)
        .call({ from: labAddress });

      return requests.map((r: any) => ({
        id: Number(r.id),
        patient: r.patient,
        doctor: r.doctor,
        lab: r.lab,
        details: r.details,
        fee: Number(r.fee),
        isFeeSet: r.isFeeSet,
        isPaid: r.isPaid,
        storjPath: r.storjPath,
        resultUploaded: r.resultUploaded,
        isRecommendedByDoctor: r.isRecommendedByDoctor,
        started: r.started,
        rejected: r.rejected,
      }));
    } catch (error) {
      console.error('Error fetching lab requests:', error);
      throw error;
    }
  }

  //  Approve or start a lab test
  async startLabTest(testId: string): Promise<void> {
    await this.ready();
    try {
      const account = await this.getDefaultAccount();
      await this.labTestContract.methods
        .startTest(testId)
        .send({ from: account });
    } catch (err) {
      console.error('Error starting lab test', err);
    }
  }

  //  Deliver lab result
  async deliverLabResult(resultId: string): Promise<void> {
    await this.ready();
    try {
      const account = await this.getDefaultAccount();
      await this.labTestContract.methods
        .deliverResult(resultId)
        .send({ from: account });
    } catch (err) {
      console.error('Error delivering lab result', err);
    }
  }

  async getLabRequestById(requestId: number) {
    await this.ready();
    return await this.labTestContract.methods
      .getRequestDetails(requestId)
      .call();
  }

  // Get all request IDs for a patient and return only those that need payment
  async getPatientPaymentRequests(patientAddr: string): Promise<any[]> {
    await this.ready();

    // get all request ids for this patient
    const ids: string[] = await this.labTestContract.methods
      .getPatientRequestIds(patientAddr)
      .call();

    const results: any[] = [];

    // fetch details for each id and filter those needing payment
    for (let i = 0; i < ids.length; i++) {
      const id = Number(ids[i]);
      const req = await this.labTestContract.methods
        .getRequestDetails(id)
        .call();

      // req fields depend on your ABI decoding; typical fields:
      // req.resultUploaded, req.isFeeSet, req.isPaid, req.fee, req.patient, req.doctor, req.details, req.storjPath
      const resultUploaded = req.resultUploaded || req[8]; // fallback indexing if needed
      const isFeeSet = req.isFeeSet || req[4];
      const isPaid = req.isPaid || req.isPaid; // try named access
      const fee = req.fee ?? req[5] ?? '0';

      // check condition: fee set, result uploaded, not paid
      if (
        (resultUploaded === true || resultUploaded === 'true') &&
        (isFeeSet === true || isFeeSet === 'true') &&
        !(isPaid === true || isPaid === 'true')
      ) {
        results.push({
          id,
          fee: fee.toString(), // string of wei — keep it as string so UI can convert/display
          testName: req.details ?? req[3],
          lab: req.lab,
          storjPath: req.storjPath ?? '',
          doctor: req.doctor,
          patient: req.patient,
        });
      }
    }

    return results;
  }

  // Doctor sends recommendation
  async recommendLabTest(patient: string, details: string): Promise<void> {
    return this.labTestContract.methods
      .recommendLabTest(patient, details)
      .send({ from: this.getDefaultAccount() });
  }

  // Get count of recommendations
  async getRecommendationCount(): Promise<number> {
    return this.labTestContract.methods.getRecommendationCount().call();
  }

  // Get unfulfilled recommendations for patient (without IDs)
  async getUnfulfilledRecommendations(patient: string): Promise<
    {
      doctor: string;
      doctorName: string;
      details: string;
      timestamp: number;
      status: string;
    }[]
  > {
    const res = await this.labTestContract.methods
      .getUnfulfilledRecommendations(patient)
      .call();

    // res is tuple arrays: doctors[], details[], timestamps[], statuses[]
    const doctors = res[0];
    const details = res[1];
    const timestamps = res[2];
    const statuses = res[3];

    // Fetch doctor names asynchronously
    const recommendations = await Promise.all(
      doctors.map(async (doc: string, i: number) => {
        const doctorName = await this.getUserName(doc).catch(
          () => 'Unknown Doctor'
        );
        return {
          doctor: doc,
          doctorName,
          details: details[i],
          timestamp: parseInt(timestamps[i]),
          status: statuses[i], // New field
        };
      })
    );

    console.log(
      'Unfulfilled recommendations with names & statuses:',
      recommendations
    );
    return recommendations;
  }

  async getUnfulfilledRecommendationsWithIds(patient: string): Promise<
    {
      id: number;
      doctor: string;
      doctorName: string;
      details: string;
      timestamp: number;
      status: string;
    }[]
  > {
    const res = await this.labTestContract.methods
      .getUnfulfilledRecommendationsWithIds(patient)
      .call();

    const ids = res[0];
    const doctors = res[1];
    const details = res[2];
    const timestamps = res[3];
    const statuses = res[4];

    // Fetch doctor names asynchronously
    const recommendations = await Promise.all(
      ids.map(async (id: string, i: number) => {
        const doctorName = await this.getUserName(doctors[i]).catch(
          () => 'Unknown Doctor'
        );
        return {
          id: Number(id),
          doctor: doctors[i],
          doctorName,
          details: details[i],
          timestamp: Number(timestamps[i]),
          status: statuses[i],
        };
      })
    );

    return recommendations;
  }

  async fulfillRecommendation(recId: number) {
    return await this.labTestContract.methods
      .fulfillRecommendation(recId)
      .send({ from: await this.getDefaultAccount() });
  }

  // Check if a recommendation already has a request
  async isRecommendationRequested(recId: number): Promise<boolean> {
    if (!this.labTestContract) {
      throw new Error('LabTest contract not initialized');
    }

    try {
      const result = await this.labTestContract.methods
        .isRecommendationRequested(recId)
        .call();
      return result; // returns true or false
    } catch (error) {
      console.error('Error checking recommendation:', error);
      return false;
    }
  }

  // Patient requests lab test for a given recommendation ID (or 0 if no recommendation)
  async requestLabTest(
    labAddress: string,
    details: string,
    doctorAddress: string,
    isRecommended: boolean,
    recId: number // 0 if no recommendation
  ): Promise<void> {
    try {
      const accounts = await this.web3.eth.getAccounts();
      const patient = accounts[0];

      await this.labTestContract.methods
        .requestLabTest(
          labAddress,
          details,
          doctorAddress,
          isRecommended,
          recId
        )
        .send({ from: patient });

      console.log('Lab test requested successfully');
    } catch (error) {
      console.error('Error requesting lab test:', error);
      throw error;
    }
  }

  // Lab sets the fee for a lab test request
  async setLabTestFee(requestId: number, feeWei: string): Promise<void> {
    return this.labTestContract.methods
      .setLabTestFee(requestId, feeWei)
      .send({ from: this.getDefaultAccount() });
  }

  // Lab uploads the result file path (e.g. Storj path)
  async uploadLabResult(requestId: number, storjPath: string): Promise<void> {
    const from = await this.getDefaultAccount();
    return this.labTestContract.methods
      .uploadLabResult(requestId, storjPath)
      .send({ from });
  }

  // Patient pays for lab test
  async payForLabTest(requestId: number, amountWei: string): Promise<void> {
    return this.labTestContract.methods
      .payForLabTest(requestId)
      .send({ from: this.getDefaultAccount(), value: amountWei });
  }

  // Fetch patient lab test requests (you may want to add a helper method in contract)
  async getPatientRequestIds(patient: string): Promise<number[]> {
    return this.labTestContract.methods.getPatientRequestIds(patient).call();
  }

  // Fetch details of lab test request by ID
  async getRequestDetails(requestId: number): Promise<any> {
    return this.labTestContract.methods.getRequestDetails(requestId).call();
  }

  async rejectTest(requestId: string) {
    try {
      const account = await this.getDefaultAccount();
      return await this.labTestContract.methods
        .rejectTest(requestId)
        .send({ from: account });
    } catch (error) {
      console.error('Error rejecting test:', error);
      throw error;
    }
  }

  async deliverResult(requestId: string, storjPath: string) {
    try {
      const account = await this.getDefaultAccount();
      return await this.labTestContract.methods
        .deliverResult(requestId, storjPath)
        .send({ from: account });
    } catch (error) {
      console.error('Error delivering result:', error);
      throw error;
    }
  }

  async requestInsuranceRegistration(
    insuranceAddress: string,
    planName: string
  ) {
    await this.ready();
    return this.insuranceClaimsContract.methods
      .requestInsuranceRegistration(insuranceAddress, planName)
      .send({ from: this.accounts[0] });
  }

  async getPatientInsurance(patientAddress: string) {
    await this.ready();
    return this.insuranceClaimsContract.methods
      .getPatientInsurance(patientAddress)
      .call();
  }

  async getPatientsByCompany(companyAddress: string): Promise<any[]> {
    const contract = await this.insuranceClaimsContract;

    // 1. Get the array of patient Ethereum addresses linked to this company
    const patientAddresses = await contract.methods
      .getPatientsByCompany(companyAddress)
      .call();

    // 2. Map each address to its full patient profile
    const patients = await Promise.all(
      patientAddresses.map(async (addr: string) => {
        const profile = await this.getPatientByAddress(addr); // assumes you already have this function
        return {
          ...profile,
          address: addr, // ✅ include Ethereum address for routing etc.
        };
      })
    );

    return patients;
  }

  async createInsuranceClaim(
    doctorAddress: string,
    labTestId: string,
    amount: number
  ) {
    await this.ready();
    return this.insuranceClaimsContract.methods
      .createClaim(doctorAddress, labTestId, amount)
      .send({ from: this.accounts[0] });
  }

  async updateInsuranceClaimStatus(claimId: number, status: number) {
    // status: 0=Pending, 1=Approved, 2=Rejected
    await this.ready();
    return this.insuranceClaimsContract.methods
      .updateClaimStatus(claimId, status)
      .send({ from: this.accounts[0] });
  }

  async requestClaim(
    details: string,
    amount: string | number,
    labRequestId: number,
    options: any
  ) {
    await this.ready();
    return this.insuranceClaimsContract.methods
      .requestClaim(details, amount, labRequestId)
      .send(options);
  }

  async getInsuranceClaim(claimId: number) {
    await this.ready();
    return this.insuranceClaimsContract.methods.getClaim(claimId).call();
  }

  async getApprovedRegistrations(insuranceAddress: string): Promise<any[]> {
    await this.ready();

    const result = await this.insuranceClaimsContract.methods
      .getApprovedPatientsDetailedByCompany(insuranceAddress)
      .call({ from: this.accounts[0] });

    // result is an array of structs
    return await Promise.all(
      result.map(async (p: any) => {
        let name = 'Unknown';
        try {
          name = await this.getUserName(p.patient);
        } catch {}

        return {
          patient: p.patient,
          patientName: name,
          planName: p.planName,
          requestDate: Number(p.requestDate) * 1000,
          approvedDate: Number(p.approvedDate) * 1000,
        };
      })
    );
  }

  async getPendingRegistrations(insuranceAddress: string): Promise<any[]> {
    await this.ready();

    const result = await this.insuranceClaimsContract.methods
      .getPendingRegistrationsByCompany(insuranceAddress)
      .call({ from: this.accounts[0] });

    const patients = result[0];
    const planNames = result[1];
    const dates = result[2];

    // Fetch patient names in parallel
    const patientNames = await Promise.all(
      patients.map(async (addr: string) => {
        try {
          return await this.getUserName(addr);
        } catch (err) {
          console.error(`Failed to fetch name for ${addr}`, err);
          return 'Unknown';
        }
      })
    );

    return patients.map((p: string, i: number) => ({
      patient: p,
      patientName: patientNames[i],
      planName: planNames[i],
      requestDate: Number(dates[i]) * 1000, // convert to ms
    }));
  }

  async getPendingClaims(insuranceAddress: string): Promise<any[]> {
    await this.ready();

    const result = await this.insuranceClaimsContract.methods
      .getPendingClaimsByCompany(insuranceAddress)
      .call({ from: this.accounts[0] });

    const patients = result.patients || result[0];
    const claimIds = result.claimIds || result[1];
    const labRequestIds = result.labRequestIds || result[2];
    const details = result.details || result[3];
    const amounts = result.amounts || result[4];
    const dates = result.dates || result[5];

    const claims = [];
    for (let i = 0; i < patients.length; i++) {
      const patientName = await this.getUserName(patients[i]);
      claims.push({
        patient: patients[i],
        patientName,
        claimId: Number(claimIds[i]),
        labRequestId: Number(labRequestIds[i]), // singular
        details: details[i],
        amount: Number(amounts[i]),
        claimDate: Number(dates[i]) * 1000,
      });
    }

    return claims;
  }

  // Get total number of patients insured
  async getTotalPatients(insuranceAddress: string): Promise<number> {
    const total = await this.insuranceClaimsContract.methods
      .getTotalPatients(insuranceAddress)
      .call();
    return parseInt(total);
  }

  // Approve patient registration
  async approveRegistration(patientAddress: string): Promise<any> {
    await this.ready();

    // Ensure address is valid
    if (!this.web3.utils.isAddress(patientAddress)) {
      throw new Error(`Invalid patient address: ${patientAddress}`);
    }

    const account = await this.getDefaultAccount();
    if (!this.web3.utils.isAddress(account)) {
      throw new Error(`Invalid sender account: ${account}`);
    }

    try {
      const receipt = await this.insuranceClaimsContract.methods
        .approveRegistration(this.web3.utils.toChecksumAddress(patientAddress))
        .send({ from: this.web3.utils.toChecksumAddress(account) });

      console.log('✅ Registration approved:', receipt);
      return receipt;
    } catch (error) {
      console.error('❌ Error approving registration:', error);
      throw error;
    }
  }

  // Reject patient registration
  async rejectRegistration(patientAddress: string): Promise<any> {
    await this.ready();
    const account = await this.getDefaultAccount();

    try {
      const receipt = await this.insuranceClaimsContract.methods
        .rejectRegistration(patientAddress)
        .send({ from: account });

      console.log('Registration rejected:', receipt);
      return receipt;
    } catch (error) {
      console.error('Error rejecting registration:', error);
      throw error;
    }
  }

  // ===================== Insurance Claims =====================

  async getApprovedClaims(insuranceAddress: string): Promise<any[]> {
    await this.ready();

    const result = await this.insuranceClaimsContract.methods
      .getApprovedClaimsByCompany(insuranceAddress)
      .call({ from: this.accounts[0] });

    const patients = result[0];
    const details = result[3];
    const amounts = result[4];
    const requestDates = result[5];
    const approvedDates = result[6];

    const patientNames = await Promise.all(
      patients.map(async (addr: string) => {
        try {
          return await this.getUserName(addr);
        } catch {
          return 'Unknown';
        }
      })
    );

    return patients.map((p: string, i: number) => ({
      patient: p,
      patientName: patientNames[i],
      details: details[i],
      amount: amounts[i],
      requestDate: Number(requestDates[i]) * 1000,
      approvedDate: Number(approvedDates[i]) * 1000,
    }));
  }

  async getRejectedClaims(insuranceAddress: string): Promise<any[]> {
    await this.ready();

    const result = await this.insuranceClaimsContract.methods
      .getRejectedClaimsByCompany(insuranceAddress)
      .call({ from: this.accounts[0] });

    const patients = result[0];
    const details = result[3];
    const amounts = result[4];
    const requestDates = result[5];
    const rejectedDates = result[6];

    const patientNames = await Promise.all(
      patients.map(async (addr: string) => {
        try {
          return await this.getUserName(addr);
        } catch {
          return 'Unknown';
        }
      })
    );

    return patients.map((p: string, i: number) => ({
      patient: p,
      patientName: patientNames[i],
      details: details[i],
      amount: amounts[i],
      requestDate: Number(requestDates[i]) * 1000,
      rejectedDate: Number(rejectedDates[i]) * 1000,
    }));
  }

  async approveClaim(
    patientAddress: string,
    claimId: number,
    labRequestId: number,
    from: string
  ) {
    return await this.insuranceClaimsContract.methods
      .approveClaim(patientAddress, claimId, labRequestId)
      .send({ from });
  }

  // Reject insurance claim
  async rejectClaim(patientAddress: string, claimId: number) {
    await this.insuranceClaimsContract.methods
      .rejectClaim(patientAddress, claimId)
      .send({ from: this.getDefaultAccount() });
  }

  // Get all reports of patient
  async getAllReports(patient: string): Promise<any[]> {
    const reports = await this.labTestContract.methods
      .getAllReports(patient)
      .call();
    return reports;
  }

  // Fetch all lab tests of a given patient
  async getAllLabReports(patientAddress: string): Promise<any[]> {
    if (!this.labTestContract) throw new Error('Contract not initialized');
    if (!patientAddress) throw new Error('Invalid patient address');

    try {
      const reports = await this.labTestContract.methods
        .getAllReports(patientAddress)
        .call({ from: patientAddress });

      console.log('Fetched lab reports:', reports);
      return reports.map((r: any) => ({
        id: Number(r.id),
        patient: r.patient,
        doctor: r.doctor,
        lab: r.lab,
        details: r.details,
        fee: Number(r.fee),
        isFeeSet: r.isFeeSet,
        isPaid: r.isPaid,
        storjPath: r.storjPath,
        resultUploaded: r.resultUploaded,
        isRecommendedByDoctor: r.isRecommendedByDoctor,
        started: r.started,
        rejected: r.rejected,
      }));
    } catch (error) {
      console.error('Error fetching lab reports:', error);
      throw error;
    }
  }

  // Get pending payment reports
  async getPendingPayment(patient: string): Promise<any[]> {
    return await this.labTestContract.methods.getPendingPayment(patient).call();
  }

  // Get completed reports
  async getCompletedReports(patient: string): Promise<any[]> {
    return await this.labTestContract.methods
      .getCompletedReports(patient)
      .call();
  }

  async depositFunds(amountWei: bigint, from: string) {
    return await this.insuranceClaimsContract.methods
      .depositFunds()
      .send({ from, value: amountWei.toString() });
  }

  async getInsuranceFunds(companyAddress: string) {
    return await this.insuranceClaimsContract.methods
      .insuranceFunds(companyAddress)
      .call();
  }

  async isDoctorRegistered(address: string): Promise<boolean> {
    await this.ready();
    try {
      const result = await this.doctorContract.methods
        .isDoctorRegistered(this.web3.utils.toChecksumAddress(address))
        .call();
      return result;
    } catch (error) {
      console.error('❌ Error checking doctor registration:', error);
      throw error;
    }
  }

  // ✅ Issue a prescription for a patient
  async issuePrescription(
    patient: string,
    diagnosis: string,
    medications: string,
    notes: string,
    shareAnonymously: boolean
  ): Promise<any> {
    await this.ready();

    // Validate patient address
    if (!this.web3.utils.isAddress(patient)) {
      throw new Error(`Invalid patient address: ${patient}`);
    }

    const account = await this.getDefaultAccount();

    if (!this.web3.utils.isAddress(account)) {
      throw new Error(`Invalid sender account: ${account}`);
    }

    // ✅ Check if the sender is a registered doctor (DoctorRegistry contract)
    const isDoctor = await this.isDoctorRegistered(account);

    if (!isDoctor) {
      throw new Error(
        '❌ You must be a registered doctor to issue prescriptions.'
      );
    }

    // ✅ Generate salt only if sharing anonymously
    const salt = shareAnonymously ? this.randomUint256().toString() : '0';

    try {
      const receipt = await this.prescriptionResearchContract.methods
        .issuePrescription(
          this.web3.utils.toChecksumAddress(patient),
          diagnosis,
          medications,
          notes,
          shareAnonymously,
          salt
        )
        .send({ from: this.web3.utils.toChecksumAddress(account) });

      console.log('✅ Prescription issued successfully:', receipt);
      return receipt;
    } catch (error) {
      console.error('❌ Error issuing prescription:', error);
      throw error;
    }
  }

  // Generate 256-bit random salt
  private randomUint256(): bigint {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    let hex = '0x';
    for (const b of bytes) hex += b.toString(16).padStart(2, '0');
    return BigInt(hex);
  }

  // ✅ Fetch all prescriptions for a given patient
  async getPrescriptions(patientAddress: string): Promise<any[]> {
    await this.ready();
    console.log('Fetching prescriptions for:', patientAddress);
    try {
      const prescriptions = await this.prescriptionResearchContract.methods
        .getPrescriptionsByPatient(patientAddress)
        .call();

      console.log('✅ Prescriptions fetched:', prescriptions);
      return prescriptions;
    } catch (error) {
      console.error('❌ Error fetching prescriptions:', error);
      throw error;
    }
  }

  // update Profile Doctor
  async updateDoctorProfile(
    firstName: string,
    lastName: string,
    title: string,
    gender: string,
    nic: string,
    registrationNumber: string,
    specialization: string,
    hospitalName: string,
    email: string,
    phone: string,
    addressInfo: string
  ): Promise<void> {
    try {
      await this.ready();
      const accounts = await this.web3.eth.getAccounts();
      const account = accounts[0];

      const tx = await this.doctorContract.methods
        .updateDoctorProfile(
          firstName,
          lastName,
          title,
          gender,
          nic,
          registrationNumber,
          specialization,
          hospitalName,
          email,
          phone,
          addressInfo
        )
        .send({ from: account });

      console.log('Doctor profile updated successfully:', tx);
    } catch (err) {
      console.error('Error updating doctor profile:', err);
      throw err;
    }
  }
  async getPrescriptionsByDiagnosis(
    searchQuery: string
  ): Promise<
    {
      anonId: string;
      diagnosis: string;
      medications: string;
      timestamp: Date;
    }[]
  > {
    const researchCountStr = await this.prescriptionResearchContract.methods
      .getResearchCount()
      .call();
    const researchCount = Number(researchCountStr);

    const batchSize = 50;
    const results: any[] = [];

    for (let offset = 0; offset < researchCount; offset += batchSize) {
      const limit = Math.min(batchSize, researchCount - offset);
      const res = await this.prescriptionResearchContract.methods
        .getResearchRecords(offset, limit)
        .call();

      const anonIds = res[0];
      const diagnoses = res[1];
      const meds = res[2];
      const timestamps = res[3];

      for (let i = 0; i < diagnoses.length; i++) {
        if (diagnoses[i].toLowerCase().includes(searchQuery.toLowerCase())) {
          results.push({
            anonId: anonIds[i],
            diagnosis: diagnoses[i],
            medications: meds[i],
            timestamp: new Date(Number(timestamps[i]) * 1000),
          });
        }
      }
    }

    return results;
  }
}
