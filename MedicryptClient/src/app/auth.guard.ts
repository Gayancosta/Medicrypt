import { Injectable } from '@angular/core';
import {
  CanActivate,
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from '@angular/router';
import { Web3Service } from './web3/web3.service';
import { UserRole } from './enums/user-role.enum';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  constructor(private web3Service: Web3Service, private router: Router) {}

  async canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Promise<boolean> {
    try {
      await this.web3Service.ready();

      const account = await this.web3Service.getDefaultAccount();
      const role: UserRole = await this.web3Service.getUserRole(account);

      const allowedRoles: UserRole[] = route.data['roles'] || [];

      if (allowedRoles.length === 0 || allowedRoles.includes(role)) {
        return true; // ✅ access granted
      } else {
        console.warn(`Access denied for role ${role} on ${state.url}`);
        this.router.navigate(['/login']); // or redirect somewhere else
        return false;
      }
    } catch (err) {
      console.error('AuthGuard error:', err);
      this.router.navigate(['/login']);
      return false;
    }
  }
}
