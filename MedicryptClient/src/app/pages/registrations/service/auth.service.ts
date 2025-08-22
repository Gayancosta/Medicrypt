import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private authState = new BehaviorSubject<any>(this.getUser());

  login(user: any) {
    localStorage.setItem('user', JSON.stringify(user));
    this.authState.next(user);
  }

  logout() {
    localStorage.removeItem('user');
    this.authState.next(null);
  }

  isLoggedIn(): boolean {
    return !!this.getUser();
  }

  getUser(): any {
    return JSON.parse(localStorage.getItem('user') || 'null');
  }

  getAuthState() {
    return this.authState.asObservable(); // For subscriptions
  }
}
