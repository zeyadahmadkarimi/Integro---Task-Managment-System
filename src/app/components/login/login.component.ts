import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ThemeService } from '../../services/theme.service';

type AuthView = 'login' | 'forgot' | 'register';
type OtpFlow = 'register' | 'forgot';
type PasswordStrengthLevel = 'Weak' | 'Medium' | 'Strong';

interface AuthUserResponse {
  id: number;
  email: string;
  mobile?: string;
  firstName: string;
  lastName: string;
}

interface PasswordRule {
  label: string;
  met: boolean;
}

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit, OnDestroy {
  activeView: AuthView = 'login';

  private readonly authApiBaseUrl = 'https://integrotaskapi.onrender.com/api/auth';
  private readonly sessionStorageKey = 'integro_active_user';

  // Login state
  username = '';
  password = '';
  captchaInput = '';
  captchaCode = '';
  rememberMe = false;
  showLoginPassword = false;
  isSubmitting = false;

  // Forgot password state
  resetIdentifier = '';
  forgotCaptchaQuestion = '';
  forgotCaptchaAnswer = '';
  forgotCaptchaInput = '';
  forgotOtpSent = false;
  forgotOtpVerified = false;
  forgotOtpInput = '';
  newPassword = '';
  confirmNewPassword = '';
  showResetPasswords = false;
  forgotResendCooldown = 0;
  private forgotTimerId: ReturnType<typeof setInterval> | null = null;

  // Register state
  registerStep = 1;
  registerEmail = '';
  registerMobile = '';
  registerOtpInput = '';
  registerResendCooldown = 0;
  private registerTimerId: ReturnType<typeof setInterval> | null = null;

  country = 'India';
  dobMonth = '';
  dobDay = '';
  dobYear = '';
  firstName = '';
  middleName = '';
  lastName = '';
  receiveOffers = true;
  registerPassword = '';
  confirmPassword = '';
  showRegisterPasswords = false;

  readonly allowedEmailDomains = ['gmail.com', 'yahoo.com', 'outlook.com'];
  readonly months = [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
  ];

  errorMessage = '';
  infoMessage = '';
  private errorTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private infoTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private router: Router,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    this.themeService.setLightMode();
    this.generateCaptcha();
    this.generateForgotCaptcha();
  }

  ngOnDestroy(): void {
    this.clearResendTimer('register');
    this.clearResendTimer('forgot');
    this.clearNotices();
  }

  private refreshView(): void {
    this.cdr.detectChanges();
  }

  get showTopBackArrow(): boolean {
    return (
      (this.activeView === 'register' && this.registerStep > 1) ||
      (this.activeView === 'forgot' && (this.forgotOtpSent || this.forgotOtpVerified))
    );
  }

  get errorTitle(): string {
    const isOtpStep =
      (this.activeView === 'register' && this.registerStep === 2) ||
      (this.activeView === 'forgot' && this.forgotOtpSent && !this.forgotOtpVerified);

    if (isOtpStep || /otp|verification code/i.test(this.errorMessage)) {
      return 'Invalid OTP';
    }

    if (this.activeView === 'login') {
      return 'Invalid Credentials';
    }

    return 'Error';
  }

  getPasswordRules(pwd: string): PasswordRule[] {
    const val = pwd || '';
    return [
      { label: 'At least 8 characters length', met: val.length >= 8 },
      { label: 'At least one upper case letter (A-Z)', met: /[A-Z]/.test(val) },
      { label: 'At least one lower case letter (a-z)', met: /[a-z]/.test(val) },
      { label: 'At least one number (0-9)', met: /\d/.test(val) },
      { label: 'At least one special symbol (!...$)', met: /[^A-Za-z0-9]/.test(val) }
    ];
  }

  get resetPasswordRules(): PasswordRule[] {
    return this.getPasswordRules(this.newPassword);
  }

  get resetPasswordStrength(): PasswordStrengthLevel {
    return this.evaluatePasswordStrength(this.newPassword);
  }

  get registerPasswordRules(): PasswordRule[] {
    return this.getPasswordRules(this.registerPassword);
  }

  get registerPasswordStrength(): PasswordStrengthLevel {
    return this.evaluatePasswordStrength(this.registerPassword);
  }

  private evaluatePasswordStrength(pwd: string): PasswordStrengthLevel {
    const count = this.getPasswordRules(pwd).filter((r) => r.met).length;
    if (count <= 2) return 'Weak';
    if (count <= 4) return 'Medium';
    return 'Strong';
  }

  private isPasswordValid(pwd: string): boolean {
    return this.getPasswordRules(pwd).every((r) => r.met);
  }

  private clearActiveSession(): void {
    try {
      sessionStorage.removeItem(this.sessionStorageKey);
    } catch {}
    try {
      localStorage.removeItem(this.sessionStorageKey);
    } catch {}
  }

  private saveSession(user: AuthUserResponse): void {
    this.clearActiveSession();
    const storage = this.rememberMe ? localStorage : sessionStorage;
    storage.setItem(
      this.sessionStorageKey,
      JSON.stringify({
        id: Number(user.id),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName
      })
    );
  }

  private showError(message: string): void {
    this.clearError();
    this.errorMessage = message;
    this.refreshView();
    this.errorTimeoutId = setTimeout(() => {
      this.errorMessage = '';
      this.errorTimeoutId = null;
      this.refreshView();
    }, 5000);
  }

  clearError(): void {
    if (this.errorTimeoutId !== null) {
      clearTimeout(this.errorTimeoutId);
      this.errorTimeoutId = null;
    }
    this.errorMessage = '';
  }

  private showInfo(message: string): void {
    this.clearInfo();
    this.infoMessage = message;
    this.refreshView();
    this.infoTimeoutId = setTimeout(() => {
      this.infoMessage = '';
      this.infoTimeoutId = null;
      this.refreshView();
    }, 5000);
  }

  private clearInfo(): void {
    if (this.infoTimeoutId !== null) {
      clearTimeout(this.infoTimeoutId);
      this.infoTimeoutId = null;
    }
    this.infoMessage = '';
  }

  private clearNotices(): void {
    this.clearError();
    this.clearInfo();
  }

  switchView(view: AuthView): void {
    this.activeView = view;
    this.clearNotices();
    this.resetRegisterFlow();
    this.resetForgotFlow();

    if (view === 'login') {
      this.generateCaptcha();
    } else if (view === 'forgot') {
      this.generateForgotCaptcha();
    }
    this.refreshView();
  }

  handleBackNavigation(): void {
    this.clearNotices();

    if (this.activeView === 'register' && this.registerStep > 1) {
      this.registerStep -= 1;
      if (this.registerStep === 1) {
        this.clearResendTimer('register');
      }
      this.refreshView();
      return;
    }

    if (this.activeView === 'forgot') {
      if (this.forgotOtpVerified) {
        this.forgotOtpVerified = false;
        this.newPassword = '';
        this.confirmNewPassword = '';
        this.refreshView();
        return;
      }

      if (this.forgotOtpSent) {
        this.forgotOtpSent = false;
        this.forgotOtpInput = '';
        this.clearResendTimer('forgot');
        this.generateForgotCaptcha();
        this.refreshView();
      }
    }
  }

  generateCaptcha(): void {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.captchaCode = code;
    this.captchaInput = '';
    this.refreshView();
  }

  generateForgotCaptcha(): void {
    const a = Math.floor(Math.random() * 9) + 1;
    const b = Math.floor(Math.random() * 9) + 1;
    this.forgotCaptchaQuestion = `${a} + ${b} = ?`;
    this.forgotCaptchaAnswer = String(a + b);
    this.forgotCaptchaInput = '';
    this.refreshView();
  }

  // ==================== 1. LOGIN ====================
  onLogin(): void {
    this.clearNotices();

    if (this.isSubmitting) return;

    const idVal = this.username.trim();
    const passVal = this.password;
    const capVal = this.captchaInput.trim();

    if (!idVal || !passVal || !capVal) {
      return;
    }

    if (capVal.toUpperCase() !== this.captchaCode) {
      this.showError('Invalid captcha. Please try again.');
      this.generateCaptcha();
      return;
    }

    this.clearActiveSession();
    this.isSubmitting = true;

    this.http
      .post<AuthUserResponse>(`${this.authApiBaseUrl}/login`, {
        identifier: idVal,
        password: passVal
      })
      .subscribe({
        next: (user) => {
          this.isSubmitting = false;
          this.themeService.setLightMode();
          this.saveSession(user);
          this.router.navigate(['/homePage']);
        },
        error: (err) => {
          this.isSubmitting = false;
          const msg =
            err?.error?.message || 'Invalid credentials. Please check email/mobile and password.';
          this.showError(msg);
          this.generateCaptcha();
        }
      });
  }

  // ==================== 2. FORGOT PASSWORD ====================
  sendForgotOtp(): void {
    if (this.isSubmitting) return;
    if (this.forgotOtpSent && this.forgotResendCooldown > 0) return;

    this.clearNotices();

    const target = this.resetIdentifier.trim();
    const capAnswer = this.forgotCaptchaInput.trim();

    if (!target || (!this.forgotOtpSent && !capAnswer)) {
      return;
    }

    if (target.includes('@') && !this.isAllowedEmailDomain(target)) {
      this.showError('Only @gmail.com, @yahoo.com, and @outlook.com emails are supported.');
      return;
    }

    if (!this.forgotOtpSent && capAnswer !== this.forgotCaptchaAnswer) {
      this.showError('Incorrect captcha answer. Please try again.');
      this.generateForgotCaptcha();
      return;
    }

    this.isSubmitting = true;
    this.http
      .post<{ message: string; email?: string }>(`${this.authApiBaseUrl}/send-otp`, {
        identifier: target,
        purpose: 'forgot'
      })
      .subscribe({
        next: (res) => {
          this.isSubmitting = false;
          this.forgotOtpSent = true;
          this.forgotOtpVerified = false;
          this.forgotOtpInput = '';
          this.startResendTimer('forgot', 60);

          const maskedTarget = this.maskIdentifier(res?.email || target);
          this.showInfo(`OTP sent to ${maskedTarget}. Please check your inbox or spam folder.`);
          this.refreshView();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.showError(err?.error?.message || 'Could not send OTP to your email.');
        }
      });
  }

  verifyForgotOtp(): void {
    if (this.isSubmitting) return;
    this.clearNotices();

    if (!this.forgotOtpSent) {
      this.showError('Please click Send OTP first.');
      return;
    }

    const otpVal = this.forgotOtpInput.trim();
    if (!otpVal) {
      return;
    }

    this.isSubmitting = true;
    this.http
      .post(`${this.authApiBaseUrl}/verify-otp`, {
        identifier: this.resetIdentifier.trim(),
        purpose: 'forgot',
        code: otpVal
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.clearResendTimer('forgot');
          this.forgotOtpVerified = true;
          this.newPassword = '';
          this.confirmNewPassword = '';
          this.showResetPasswords = false;
          this.refreshView();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.showError(err?.error?.message || 'Invalid OTP.');
        }
      });
  }

  verifyForgotOtpAndReset(): void {
    this.clearNotices();

    if (this.isSubmitting) return;

    if (!this.newPassword.trim() || !this.confirmNewPassword.trim()) {
      return;
    }

    if (!this.isPasswordValid(this.newPassword)) {
      this.showError('Password does not meet all security requirements.');
      return;
    }

    if (this.newPassword !== this.confirmNewPassword) {
      this.showError('New passwords do not match.');
      return;
    }

    this.isSubmitting = true;
    this.http
      .post(`${this.authApiBaseUrl}/reset-password`, {
        identifier: this.resetIdentifier.trim(),
        newPassword: this.newPassword
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.switchView('login');
          this.showInfo('Password reset successful. You can now log in.');
        },
        error: (err) => {
          this.isSubmitting = false;
          const msg = err?.error?.message || 'Could not update password.';
          this.showError(msg);
        }
      });
  }

  // ==================== 3. CREATE ACCOUNT ====================
  submitRegisterContact(): void {
    if (this.isSubmitting) return;
    this.clearNotices();

    const email = this.registerEmail.trim().toLowerCase();
    const mobileDigits = this.registerMobile.replace(/\D/g, '');

    if (!email || !this.registerMobile.trim()) {
      return;
    }

    if (!this.isAllowedEmailDomain(email)) {
      this.showError('Please enter a valid email address.');
      return;
    }

    if (mobileDigits.length !== 10) {
      this.showError('Please enter a valid 10-digit mobile number.');
      return;
    }

    this.registerEmail = email;
    this.registerMobile = mobileDigits;
    this.isSubmitting = true;

    this.http
      .post<{ available?: boolean }>(`${this.authApiBaseUrl}/check-contact`, {
        email: this.registerEmail,
        mobile: this.registerMobile
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.issueRegisterOtp(true);
        },
        error: (err) => {
          this.isSubmitting = false;
          const msg =
            err?.error?.message ||
            (err?.status === 409
              ? 'This email or mobile number is already registered.'
              : 'Could not verify email or mobile number.');
          this.showError(msg);
          this.refreshView();
        }
      });
  }

  resendRegisterOtp(): void {
    if (this.isSubmitting || this.registerResendCooldown > 0) return;
    this.clearNotices();
    this.issueRegisterOtp(false);
  }

  private issueRegisterOtp(moveToStep2: boolean): void {
    this.isSubmitting = true;
    this.http
      .post(`${this.authApiBaseUrl}/send-otp`, {
        identifier: this.registerEmail,
        purpose: 'register'
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          if (moveToStep2) {
            this.registerStep = 2;
          }
          this.registerOtpInput = '';
          this.startResendTimer('register', 60);
          this.showInfo(`Verification code sent to ${this.registerEmail}. Check your inbox or spam folder.`);
          this.refreshView();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.showError(err?.error?.message || 'Could not send verification code to email.');
        }
      });
  }

  verifyRegisterEmailOtp(): void {
    if (this.isSubmitting) return;
    this.clearNotices();

    const otpVal = this.registerOtpInput.trim();
    if (!otpVal) {
      return;
    }

    this.isSubmitting = true;
    this.http
      .post(`${this.authApiBaseUrl}/verify-otp`, {
        identifier: this.registerEmail,
        purpose: 'register',
        code: otpVal
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.clearResendTimer('register');
          this.registerStep = 3;
          this.refreshView();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.showError(err?.error?.message || 'Invalid OTP.');
        }
      });
  }

  private getMaxDaysInMonth(month: number, year: number): number {
    return new Date(year, month, 0).getDate();
  }

  submitRegisterDetails(): void {
    this.clearNotices();

    const cleanCountry = this.country.trim();
    const cleanMonth = this.dobMonth.trim();
    const cleanDay = this.dobDay.trim();
    const cleanYear = this.dobYear.trim();

    if (!cleanCountry || !cleanMonth || !cleanDay || !cleanYear) {
      this.showError('Please select country and enter a valid birth date.');
      return;
    }

    if (!/^\d{1,2}$/.test(cleanDay) || !/^\d{4}$/.test(cleanYear)) {
      this.showError('Please enter a valid day and 4-digit year.');
      return;
    }

    const monthNum = Number(cleanMonth);
    const dayNum = Number(cleanDay);
    const yearNum = Number(cleanYear);
    const currentYear = new Date().getFullYear();

    if (monthNum < 1 || monthNum > 12 || yearNum < 1900 || yearNum > currentYear) {
      this.showError('Please enter a valid birth month and year.');
      return;
    }

    const maxDays = this.getMaxDaysInMonth(monthNum, yearNum);
    if (dayNum < 1 || dayNum > maxDays) {
      this.showError(`Please enter a valid day (1–${maxDays}) for the selected month and year.`);
      return;
    }

    this.dobDay = String(dayNum).padStart(2, '0');
    this.dobMonth = String(monthNum).padStart(2, '0');
    this.registerStep = 4;
    this.refreshView();
  }

  submitRegisterName(): void {
    this.clearNotices();

    if (!this.firstName.trim() || !this.lastName.trim()) {
      return;
    }

    this.registerStep = 5;
    this.refreshView();
  }

  submitRegisterPassword(): void {
    this.clearNotices();

    if (this.isSubmitting) return;

    if (!this.registerPassword.trim() || !this.confirmPassword.trim()) {
      return;
    }

    if (!this.isPasswordValid(this.registerPassword)) {
      this.showError('Password does not meet all security requirements.');
      return;
    }

    if (this.registerPassword !== this.confirmPassword) {
      this.showError('Passwords do not match.');
      return;
    }

    this.isSubmitting = true;
    const payload = {
      email: this.registerEmail,
      mobile: this.registerMobile,
      country: this.country.trim(),
      dob: `${this.dobYear}-${this.dobMonth}-${this.dobDay.padStart(2, '0')}`,
      firstName: this.firstName.trim(),
      middleName: this.middleName.trim() || null,
      lastName: this.lastName.trim(),
      password: this.registerPassword,
      receiveOffers: this.receiveOffers
    };

    this.http.post<AuthUserResponse>(`${this.authApiBaseUrl}/register`, payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.switchView('login');
        this.showInfo('Account created securely in database. You can now log in.');
      },
      error: (err) => {
        this.isSubmitting = false;
        const msg =
          err?.error?.message ||
          (err?.status === 409
            ? 'This email or mobile is already registered.'
            : 'Could not save account to server.');
        this.showError(msg);
      }
    });
  }

  // ==================== HELPERS ====================
  private isAllowedEmailDomain(email: string): boolean {
    const trimmed = email.trim().toLowerCase();
    const parts = trimmed.split('@');
    if (parts.length !== 2 || !parts[0]) return false;
    return this.allowedEmailDomains.includes(parts[1]);
  }

  private maskIdentifier(value: string): string {
    const trimmed = value.trim();
    if (trimmed.includes('@')) return this.maskEmail(trimmed);
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length >= 6) return this.maskMobile(digits);
    return `${trimmed.slice(0, 2)}***`;
  }

  private maskEmail(email: string): string {
    const trimmed = email.trim();
    const atIndex = trimmed.indexOf('@');
    if (atIndex <= 0) return trimmed;
    const localPart = trimmed.slice(0, atIndex);
    const domainPart = trimmed.slice(atIndex);
    const visiblePrefix = localPart.slice(0, Math.min(2, localPart.length));
    return `${visiblePrefix}*****${domainPart}`;
  }

  private maskMobile(mobile: string): string {
    const digits = mobile.replace(/\D/g, '');
    if (digits.length <= 4) return digits;
    return `${'*'.repeat(digits.length - 4)}${digits.slice(-4)}`;
  }

  private resetRegisterFlow(): void {
    this.registerStep = 1;
    this.registerEmail = '';
    this.registerMobile = '';
    this.registerOtpInput = '';
    this.country = 'India';
    this.dobMonth = '';
    this.dobDay = '';
    this.dobYear = '';
    this.firstName = '';
    this.middleName = '';
    this.lastName = '';
    this.receiveOffers = true;
    this.registerPassword = '';
    this.confirmPassword = '';
    this.showRegisterPasswords = false;
    this.clearResendTimer('register');
  }

  private resetForgotFlow(): void {
    this.resetIdentifier = '';
    this.forgotCaptchaQuestion = '';
    this.forgotCaptchaAnswer = '';
    this.forgotCaptchaInput = '';
    this.forgotOtpSent = false;
    this.forgotOtpVerified = false;
    this.forgotOtpInput = '';
    this.newPassword = '';
    this.confirmNewPassword = '';
    this.showResetPasswords = false;
    this.clearResendTimer('forgot');
  }

  private startResendTimer(flow: OtpFlow, seconds: number): void {
    this.clearResendTimer(flow);

    if (flow === 'register') {
      this.registerResendCooldown = seconds;
      this.refreshView();
      this.registerTimerId = setInterval(() => {
        this.registerResendCooldown -= 1;
        if (this.registerResendCooldown <= 0) {
          this.clearResendTimer('register');
        }
        this.refreshView();
      }, 1000);
      return;
    }

    this.forgotResendCooldown = seconds;
    this.refreshView();
    this.forgotTimerId = setInterval(() => {
      this.forgotResendCooldown -= 1;
      if (this.forgotResendCooldown <= 0) {
        this.clearResendTimer('forgot');
      }
      this.refreshView();
    }, 1000);
  }

  private clearResendTimer(flow: OtpFlow): void {
    if (flow === 'register') {
      if (this.registerTimerId !== null) {
        clearInterval(this.registerTimerId);
        this.registerTimerId = null;
      }
      this.registerResendCooldown = 0;
      return;
    }

    if (this.forgotTimerId !== null) {
      clearInterval(this.forgotTimerId);
      this.forgotTimerId = null;
    }
    this.forgotResendCooldown = 0;
  }
}