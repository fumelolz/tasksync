import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  username = '';
  password = '';
  mfaToken = '';
  errorMessage = '';
  successMessage = '';
  requiresMFA = false;
  userId: number | null = null;
  loading = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async onLogin() {
    if (!this.username || !this.password) {
      this.errorMessage = 'Por favor completa todos los campos';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const response = await this.authService.login(this.username, this.password);

      if (response.requiresMFA) {
        this.requiresMFA = true;
        this.userId = response.userId || null;
        this.successMessage = 'Credenciales correctas. Ingresa el código MFA';
      } else {
        this.successMessage = 'Login exitoso';
        setTimeout(() => {
          this.router.navigate(['/tasks']);
        }, 500);
      }
    } catch (error: any) {
      this.errorMessage = error;
    } finally {
      this.loading = false;
    }
  }

  async onVerifyMFA() {
    if (!this.mfaToken || !this.userId) {
      this.errorMessage = 'Por favor ingresa el código MFA';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await this.authService.verifyMFA(this.userId, this.mfaToken);
      this.successMessage = 'Autenticación exitosa';
      
      setTimeout(() => {
        this.router.navigate(['/tasks']);
      }, 500);
    } catch (error: any) {
      this.errorMessage = error;
      this.mfaToken = '';
    } finally {
      this.loading = false;
    }
  }

  resetForm() {
    this.requiresMFA = false;
    this.userId = null;
    this.mfaToken = '';
    this.password = '';
    this.errorMessage = '';
    this.successMessage = '';
  }
}
