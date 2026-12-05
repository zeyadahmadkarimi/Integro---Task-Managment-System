import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

type AuthView = 'login' | 'forgot' | 'register';
type OtpFlow = 'register' | 'forgot';
type PasswordStrengthLevel = 'Weak' | 'Medium' | 'Strong';

interface CloudUserRow {
  id: number;
  email: string;
  mobile: string;
  first_name: string;
  last_name: string;
  password: string;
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

  private readonly supabaseUrl = 'https://YOUR_PROJECT_ID.supabase.co';
  private readonly supabaseAnonKey = 'YOUR_SUPABASE_ANON_KEY';
  private readonly tableEndpoint = `${this.supabaseUrl}/rest/v1/integro_users`;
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
  generatedForgotOtp = '';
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
  generatedRegisterOtp = '';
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
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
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

  private get headers(): HttpHeaders {
    return new HttpHeaders({
      apikey: this.supabaseAnonKey,
      Authorization: `Bearer ${this.supabaseAnonKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    });
  }

  get showTopBackArrow(): boolean {
    return (
      (this.activeView === 'register' && this.registerStep > 1) ||
      (this.activeView === 'forgot' && (this.forgotOtpSent || this.forgotOtpVerified))
    );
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

  private saveSession(user: { email: string; first_name: string; last_name: string }): void {
    const storage = this.rememberMe ? localStorage : sessionStorage;
    storage.setItem(
      this.sessionStorageKey,
      JSON.stringify({
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name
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
        this.generatedForgotOtp = '';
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

    // Let browser native `required` ("Please fill out this field.") handle empty inputs first
    if (!idVal || !passVal || !capVal) {
      return;
    }

    if (capVal.toUpperCase() !== this.captchaCode) {
      this.showError('Invalid captcha. Please try again.');
      this.generateCaptcha();
      return;
    }

    this.isSubmitting = true;
    const filter = idVal.includes('@')
      ? `email=eq.${encodeURIComponent(idVal.toLowerCase())}`
      : `mobile=eq.${encodeURIComponent(idVal.replace(/\D/g, ''))}`;

    this.http
      .get<CloudUserRow[]>(`${this.tableEndpoint}?${filter}&select=id,email,mobile,first_name,last_name,password`, {
        headers: this.headers
      })
      .subscribe({
        next: (rows) => {
          this.isSubmitting = false;
          const user = rows?.[0];
          if (!user || user.password !== passVal) {
            this.showError('Invalid credentials. Please check email/mobile and password.');
            this.generateCaptcha();
            return;
          }

          this.saveSession(user);
          this.router.navigate(['/home']);
        },
        error: () => {
          this.isSubmitting = false;
          this.showError('Cloud database connection failed. Check Supabase URL and key.');
          this.generateCaptcha();
        }
      });
  }

  // ==================== 2. FORGOT PASSWORD ====================
  sendForgotOtp(): void {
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

    this.generatedForgotOtp = Math.floor(100000 + Math.random() * 900000).toString();
    this.forgotOtpSent = true;
    this.forgotOtpVerified = false;
    this.forgotOtpInput = '';
    this.startResendTimer('forgot', 60);

    const maskedTarget = this.maskIdentifier(target);
    this.showInfo(`OTP sent to ${maskedTarget} (Demo OTP: ${this.generatedForgotOtp}).`);
    this.refreshView();
  }

  verifyForgotOtp(): void {
    this.clearNotices();

    if (!this.forgotOtpSent) {
      this.showError('Please click Send OTP first.');
      return;
    }

    const otpVal = this.forgotOtpInput.trim();
    if (!otpVal) {
      return;
    }

    if (otpVal !== this.generatedForgotOtp) {
      this.showError('Invalid OTP. Please enter the 6-digit code.');
      return;
    }

    this.clearResendTimer('forgot');
    this.forgotOtpVerified = true;
    this.newPassword = '';
    this.confirmNewPassword = '';
    this.showResetPasswords = false;
    this.refreshView();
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

    const raw = this.resetIdentifier.trim();
    const filter = raw.includes('@')
      ? `email=eq.${encodeURIComponent(raw.toLowerCase())}`
      : `mobile=eq.${encodeURIComponent(raw.replace(/\D/g, ''))}`;

    this.isSubmitting = true;
    this.http
      .patch<CloudUserRow[]>(
        `${this.tableEndpoint}?${filter}`,
        { password: this.newPassword },
        { headers: this.headers }
      )
      .subscribe({
        next: (updatedRows) => {
          this.isSubmitting = false;
          if (!updatedRows || updatedRows.length === 0) {
            this.showError('No matching account found for this email/mobile.');
            return;
          }

          this.switchView('login');
          this.showInfo('Password reset successful. You can now log in.');
        },
        error: () => {
          this.isSubmitting = false;
          this.showError('Could not update password. Check Supabase config and policies.');
        }
      });
  }

  // ==================== 3. CREATE ACCOUNT ====================
  submitRegisterContact(): void {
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
    this.registerStep = 2;
    this.issueRegisterOtp();
    this.refreshView();
  }

  resendRegisterOtp(): void {
    if (this.registerResendCooldown > 0) return;
    this.clearNotices();
    this.issueRegisterOtp();
  }

  private issueRegisterOtp(): void {
    this.generatedRegisterOtp = Math.floor(100000 + Math.random() * 900000).toString();
    this.registerOtpInput = '';
    this.startResendTimer('register', 60);
    this.showInfo(`Verification code sent to ${this.registerEmail} (Demo OTP: ${this.generatedRegisterOtp}).`);
  }

  verifyRegisterEmailOtp(): void {
    this.clearNotices();

    const otpVal = this.registerOtpInput.trim();
    if (!otpVal) {
      return;
    }

    if (otpVal !== this.generatedRegisterOtp) {
      this.showError('Invalid verification code.');
      return;
    }

    this.clearResendTimer('register');
    this.registerStep = 3;
    this.refreshView();
  }

  submitRegisterDetails(): void {
    this.clearNotices();

    if (!this.country.trim() || !this.dobMonth || !this.dobDay.trim() || !this.dobYear.trim()) {
      return;
    }

    const dayNum = Number(this.dobDay.trim());
    const yearNum = Number(this.dobYear.trim());
    const currentYear = new Date().getFullYear();

    if (!/^\d{1,2}$/.test(this.dobDay.trim()) || dayNum < 1 || dayNum > 31) {
      this.showError('Please enter a valid day (1–31).');
      return;
    }

    if (!/^\d{4}$/.test(this.dobYear.trim()) || yearNum < 1900 || yearNum > currentYear) {
      this.showError('Please enter a valid 4-digit birth year.');
      return;
    }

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
      first_name: this.firstName.trim(),
      middle_name: this.middleName.trim() || null,
      last_name: this.lastName.trim(),
      password: this.registerPassword,
      receive_offers: this.receiveOffers
    };

    this.http.post(this.tableEndpoint, payload, { headers: this.headers }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.switchView('login');
        this.showInfo('Account created in cloud database. You can now log in.');
      },
      error: (err) => {
        this.isSubmitting = false;
        const msg =
          err?.status === 409
            ? 'This email is already registered.'
            : 'Could not save account to cloud database.';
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
    this.generatedRegisterOtp = '';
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
    this.generatedForgotOtp = '';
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