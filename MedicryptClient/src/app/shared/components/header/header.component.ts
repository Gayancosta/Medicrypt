import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../pages/registrations/service/auth.service';
import { RouterLink } from '@angular/router';
import { Web3Service } from '../../../web3/web3.service';
import { UserRole } from '../../../enums/user-role.enum';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, CommonModule], // ✅ Add this
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent implements OnInit {
  user: string | null = null;
  filteredPatients: any[] = [];
  loading = true;
  error: string | null = null;
  constructor(
    private web3Service: Web3Service,
    public authService: AuthService,
    private router: Router
  ) {}

  async ngOnInit() {
    try {
      await this.web3Service.ready();
      this.user = await this.web3Service.getDefaultAccount();
    } catch (err: any) {
      console.error('Error loading patients:', err);
      this.error = err.message || 'Failed to load patients.';
    } finally {
      this.loading = false;
    }
  }

  async viewPatient(address: string) {
    if (!address) {
      console.error('Invalid patient address:', address);
      return;
    }

    try {
      const role = await this.web3Service.getUserRole(address);
      console.log('User role:', role);

      switch (role) {
        case UserRole.Patient:
          this.router.navigate(['/patient-dashboard']);
          break;
        case UserRole.Doctor:
          this.router.navigate(['/doctor-dashboard']);
          break;
        case UserRole.Hospital:
          this.router.navigate(['/hospital-dashboard']);
          break;
        case UserRole.Insurance:
          this.router.navigate(['/insurance-dashboard']);
          break;
        case UserRole.Laboratory:
          this.router.navigate(['/laboratory-dashboard']);
          break;
        case UserRole.Researcher:
          this.router.navigate(['/researcher-dashboard']);
          break;
        default:
          console.warn('Unknown role, redirecting to generic profile');
          this.router.navigate(['/profile'], {
            state: { address: address },
          });

          break;
      }
    } catch (error) {
      console.error('Failed to determine user role:', error);
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
