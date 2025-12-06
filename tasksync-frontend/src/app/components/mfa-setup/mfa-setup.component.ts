import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-mfa-setup',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './mfa-setup.component.html',
  styleUrl: './mfa-setup.component.css'
})
export class MfaSetupComponent implements OnInit {
  qrCode: SafeUrl | null = null;
  secret = '';
  verificationCode = '';
  errorMessage = '';
  successMessage = '';
  loading = false;
  step: 'generate' | 'verify' = 'generate';
  currentUser: any;

  constructor(
    private authService: AuthService,
    private router: Router,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    if (this.currentUser.mfaEnabled) {
      this.successMessage = 'Ya tienes MFA habilitado';
    }
  }

  async generateQR() {
    this.loading = true;
    this.errorMessage = '';
    
    try {
      const response = await this.authService.generateMFA();
      this.qrCode = this.sanitizer.bypassSecurityTrustUrl(response.qrCode);
      this.secret = response.secret;
      this.step = 'verify';
      this.successMessage = 'Código QR generado. Escanéalo con tu aplicación autenticadora';
    } catch (error: any) {
      this.errorMessage = error;
    } finally {
      this.loading = false;
    }
  }

  async verifyAndEnable() {
    if (!this.verificationCode || this.verificationCode.length !== 6) {
      this.errorMessage = 'Por favor ingresa un código de 6 dígitos';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await this.authService.enableMFA(this.verificationCode);
      this.successMessage = 'MFA habilitado exitosamente. Redirigiendo...';
      
      setTimeout(() => {
        this.router.navigate(['/tasks']);
      }, 2000);
    } catch (error: any) {
      this.errorMessage = error;
      this.verificationCode = '';
    } finally {
      this.loading = false;
    }
  }

  skipMFA() {
    this.router.navigate(['/tasks']);
  }
}
