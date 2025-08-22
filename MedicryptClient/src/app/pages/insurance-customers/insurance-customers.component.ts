import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Web3Service } from '../../web3/web3.service';

@Component({
  selector: 'app-insurance-customers',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './insurance-customers.component.html',
  styleUrls: ['./insurance-customers.component.scss'],
})
export class InsuranceCustomersComponent implements OnInit {
  customers: any[] = [];
  filteredCustomers: any[] = [];
  loading = true;
  error: string | null = null;

  constructor(private web3Service: Web3Service, private router: Router) {}

  async ngOnInit() {
    try {
      await this.web3Service.ready();

      const account = await this.web3Service.getDefaultAccount();
      this.customers = await this.web3Service.getPatientsByCompany(account);

      console.log('Insurance Customers loaded:', this.customers);
      this.filteredCustomers = [...this.customers];
    } catch (err: any) {
      console.error('Error loading insurance customers:', err);
      this.error = err.message || 'Failed to load customers.';
    } finally {
      this.loading = false;
    }
  }

  filterCustomers(event: Event) {
    const searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredCustomers = this.customers.filter(
      (customer) =>
        customer.firstName.toLowerCase().includes(searchTerm) ||
        customer.lastName.toLowerCase().includes(searchTerm) ||
        customer.gender.toLowerCase().includes(searchTerm)
    );
  }

  viewCustomer(address: string) {
    if (!address) {
      console.error('Invalid customer address:', address);
      return;
    }

    this.router.navigate(['/patient-details'], {
      state: { patientAddress: address },
    });
  }
}
