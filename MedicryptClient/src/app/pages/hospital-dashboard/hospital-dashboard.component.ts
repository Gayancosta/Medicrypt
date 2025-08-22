import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Web3Service } from '../../web3/web3.service';

interface User {
  id: string;
  name: string;
  role: 'PATIENT' | 'DOCTOR' | 'LABORATORY';
  email?: string;
  contact?: string;
  specialty?: string;
  dob?: string;
  address?: string;
}

interface Tab {
  id: string;
  label: string;
  icon: string;
  role: 'PATIENT' | 'DOCTOR' | 'LABORATORY';
}

interface FormField {
  name: string;
  placeholder: string;
  type: string;
  required?: boolean;
}

@Component({
  selector: 'app-hospital-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './hospital-dashboard.component.html',
  styleUrls: ['./hospital-dashboard.component.scss'],
})
export class HospitalDashboardComponent implements OnInit {
  activeTab = 'PATIENTS';
  showModal = false;
  users: { [key: string]: User } = {};
  searchTerm = '';
  newUserForm: any = {};
  loading = false;
  error = '';

  tabs: Tab[] = [
    { id: 'PATIENTS', label: 'Patients', icon: '👥', role: 'PATIENT' },
    { id: 'DOCTORS', label: 'Doctors', icon: '👨‍⚕️', role: 'DOCTOR' },
    { id: 'LABS', label: 'Laboratories', icon: '🧪', role: 'LABORATORY' },
  ];

  constructor(private router: Router, private web3Service: Web3Service) {}

  async ngOnInit() {
    try {
      this.loading = true;
      await this.web3Service.ready();
      await this.loadUsers();
      this.resetForm();
    } catch (err) {
      console.error('Error initializing component:', err);
      this.error = 'Failed to load blockchain data.';
    } finally {
      this.loading = false;
    }
  }

  async loadUsers() {
    try {
      const [patients, doctors, labs] = await Promise.all([
        this.web3Service.getAllPatients(),
        this.web3Service.getAllDoctors(),
        this.web3Service.getAllLaboratories(),
      ]);

      this.users = {};

      patients.forEach((pat: any) => {
        const address = pat.address;
        this.users[address] = {
          id: address,
          role: 'PATIENT',
          name: `${pat.title} ${pat.firstName} ${pat.lastName}`.trim(),
          email: pat.email,
          contact: pat.phone,
          dob: pat.dob,
          address: pat.patientAddress,
        };
      });

      doctors.forEach((doc: any) => {
        const address = doc.address;
        this.users[address] = {
          id: address,
          role: 'DOCTOR',
          name: `${doc.title} ${doc.firstName} ${doc.lastName}`.trim(),
          email: doc.email,
          contact: doc.phone,
          specialty: doc.specialization,
          address: doc.addressInfo,
        };
      });

      labs.forEach((lab: any) => {
        const address = lab.address;
        this.users[address] = {
          id: address,
          role: 'LABORATORY',
          name: lab.labName,
          email: lab.email,
          contact: lab.phone,
          address: lab.addressInfo,
        };
      });
    } catch (error) {
      console.error('Error loading users from blockchain:', error);
      this.error = 'Failed to load users from blockchain.';
    }
  }

  get activeTabLabel(): string {
    const tab = this.tabs.find((t) => t.id === this.activeTab);
    return tab?.label?.toLowerCase() || '';
  }

  get currentRole(): 'PATIENT' | 'DOCTOR' | 'LABORATORY' {
    const tab = this.tabs.find((t) => t.id === this.activeTab);
    return tab ? tab.role : 'PATIENT';
  }

  get filteredUsers(): [string, User][] {
    const roleFiltered = Object.entries(this.users).filter(
      ([address, user]) => user.role === this.currentRole
    );

    if (!this.searchTerm) {
      return roleFiltered;
    }

    const lowerSearch = this.searchTerm.toLowerCase();

    return roleFiltered.filter(
      ([address, user]) =>
        user.name.toLowerCase().includes(lowerSearch) ||
        address.toLowerCase().includes(lowerSearch) ||
        (user.email && user.email.toLowerCase().includes(lowerSearch)) ||
        (user.specialty && user.specialty.toLowerCase().includes(lowerSearch))
    );
  }

  get roleFields(): FormField[] {
    const commonFields: FormField[] = [
      { name: 'name', placeholder: 'Full Name', type: 'text', required: true },
    ];

    switch (this.currentRole) {
      case 'PATIENT':
        return [
          ...commonFields,
          {
            name: 'dob',
            placeholder: 'Date of Birth',
            type: 'date',
            required: true,
          },
          {
            name: 'email',
            placeholder: 'Email',
            type: 'email',
            required: true,
          },
          {
            name: 'contact',
            placeholder: 'Contact Number',
            type: 'tel',
            required: true,
          },
          {
            name: 'address',
            placeholder: 'Address',
            type: 'text',
            required: false,
          },
        ];
      case 'DOCTOR':
        return [
          ...commonFields,
          {
            name: 'specialty',
            placeholder: 'Medical Specialty',
            type: 'text',
            required: true,
          },
          {
            name: 'email',
            placeholder: 'Email',
            type: 'email',
            required: true,
          },
          {
            name: 'contact',
            placeholder: 'Contact Number',
            type: 'tel',
            required: true,
          },
        ];
      case 'LABORATORY':
        return [
          {
            name: 'name',
            placeholder: 'Laboratory Name',
            type: 'text',
            required: true,
          },
          {
            name: 'email',
            placeholder: 'Email',
            type: 'email',
            required: true,
          },
          {
            name: 'contact',
            placeholder: 'Contact Number',
            type: 'tel',
            required: true,
          },
          {
            name: 'address',
            placeholder: 'Address',
            type: 'text',
            required: true,
          },
        ];
      default:
        return commonFields;
    }
  }

  setActiveTab(tabId: string) {
    this.activeTab = tabId;
    this.searchTerm = '';
  }

  openModal() {
    this.showModal = true;
    this.resetForm();
  }

  closeModal() {
    this.showModal = false;
    this.resetForm();
  }

  resetForm() {
    this.newUserForm = {};
  }

  onFormFieldChange(value: string, fieldName: string) {
    this.newUserForm[fieldName] = value;
  }

  onSearchChange(event: any) {
    this.searchTerm = event.target.value;
  }

  handleSubmit() {
    alert('Please integrate user creation on blockchain via Web3!');
    this.closeModal();
  }

  showSuccessMessage(message: string) {
    alert(message);
  }

  getUserCount(role: 'PATIENT' | 'DOCTOR' | 'LABORATORY'): number {
    return Object.values(this.users).filter((user) => user.role === role)
      .length;
  }

  getTabIcon(tabId: string): string {
    const tab = this.tabs.find((t) => t.id === tabId);
    return tab ? tab.icon : '📋';
  }

  formatRole(role: string): string {
    return role.charAt(0) + role.slice(1).toLowerCase();
  }

  goBack() {
    this.router.navigate(['/hospital']);
  }
  goToWorkRequests() {
    this.router.navigate(['/hospital-jobs']);
  }
}
