import { ChangeDetectorRef, Component } from '@angular/core';

/* ==========================================================================
   1. Types & Interfaces
   ========================================================================== */
interface PasswordRule {
  label: string;
  isValid: boolean;
}

interface ProfileBackup {
  firstName: string;
  middleName: string;
  lastName: string;
  country: string;
  dobMonth: string;
  dobDay: string;
  dobYear: string;
  bio: string;
}

export interface ProfileData {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  country?: string;
  email?: string;
  dobMonth?: string;
  dobDay?: string;
  dobYear?: string;
  bio?: string;
  memberSince?: string;
  notifyTaskReminders?: boolean;
  notifySecurityAlerts?: boolean;
  notifyProductUpdates?: boolean;
  lastLoginIp?: string;
  lastLoginLocation?: string;
  lastLoginTime?: string;
}

/* ==========================================================================
   2. Component Definition
   ========================================================================== */
@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profilePage.html',
  styleUrls: ['./profilePage.css']
})
export class ProfileComponent {
  /* ------------------------------------------------------------------------
     2.1 Account Metadata, Preferences & Summary State
     ------------------------------------------------------------------------ */
  memberSince = '';
  lastLoginIp = '';
  lastLoginLocation = '';
  lastLoginTime = '';

  notifyTaskReminders = false;
  notifySecurityAlerts = false;
  notifyProductUpdates = false;

  savedFirstName = '';
  savedMiddleName = '';
  savedLastName = '';
  savedEmail = '';
  savedBio = '';

  /* ------------------------------------------------------------------------
     2.2 Personal Info Form State, Backup & Password State
     ------------------------------------------------------------------------ */
  firstName = '';
  middleName = '';
  lastName = '';
  country = '';
  email = '';
  dobMonth = '';
  dobDay = '';
  dobYear = '';
  bio = '';

  private originalProfile: ProfileBackup = {
    firstName: '',
    middleName: '',
    lastName: '',
    country: '',
    dobMonth: '',
    dobDay: '',
    dobYear: '',
    bio: ''
  };

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  showPasswords = false;

  isPopupOpen = false;
  popupTitle = '';
  popupMessage = '';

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

  constructor(private changeDetector: ChangeDetectorRef) {}

  /* ------------------------------------------------------------------------
     2.3 Computed Getters (Profile Display & Password Validation Rules)
     ------------------------------------------------------------------------ */
  get fullName(): string {
    return (
      [this.savedFirstName.trim(), this.savedMiddleName.trim(), this.savedLastName.trim()]
        .filter(Boolean)
        .join(' ') || '—'
    );
  }

  get userInitial(): string {
    return (this.savedFirstName.trim().charAt(0) || '?').toUpperCase();
  }

  get canTogglePasswords(): boolean {
    return Boolean(this.newPassword.trim() || this.confirmPassword.trim());
  }

  get passwordRules(): PasswordRule[] {
    const password = this.newPassword || '';
    return [
      { label: 'At least 8 characters length', isValid: password.length >= 8 },
      { label: 'At least one number (0...9)', isValid: /[0-9]/.test(password) },
      { label: 'At least one lower case letter (a...z)', isValid: /[a-z]/.test(password) },
      { label: 'At least one special symbol (!...$)', isValid: /[^A-Za-z0-9]/.test(password) },
      { label: 'At least one upper case letter (A-Z)', isValid: /[A-Z]/.test(password) }
    ];
  }

  get primaryPasswordRules(): PasswordRule[] {
    return this.passwordRules.slice(0, 3);
  }

  get secondaryPasswordRules(): PasswordRule[] {
    return this.passwordRules.slice(3);
  }

  /* ------------------------------------------------------------------------
     2.4 Profile Load, Save, Discard & Password Handlers
     ------------------------------------------------------------------------ */
  loadProfileFromDb(profileData: ProfileData): void {
    this.firstName = profileData.firstName ?? '';
    this.middleName = profileData.middleName ?? '';
    this.lastName = profileData.lastName ?? '';
    this.country = profileData.country ?? '';
    this.email = profileData.email ?? '';
    this.dobMonth = profileData.dobMonth ?? '';
    this.dobDay = profileData.dobDay ?? '';
    this.dobYear = profileData.dobYear ?? '';
    this.bio = profileData.bio ?? '';
    this.memberSince = profileData.memberSince ?? '';

    this.notifyTaskReminders = Boolean(profileData.notifyTaskReminders);
    this.notifySecurityAlerts = Boolean(profileData.notifySecurityAlerts);
    this.notifyProductUpdates = Boolean(profileData.notifyProductUpdates);

    this.lastLoginIp = profileData.lastLoginIp ?? '';
    this.lastLoginLocation = profileData.lastLoginLocation ?? '';
    this.lastLoginTime = profileData.lastLoginTime ?? '';

    this.savedFirstName = this.firstName;
    this.savedMiddleName = this.middleName;
    this.savedLastName = this.lastName;
    this.savedEmail = this.email;
    this.savedBio = this.bio;

    this.originalProfile = {
      firstName: this.firstName,
      middleName: this.middleName,
      lastName: this.lastName,
      country: this.country,
      dobMonth: this.dobMonth,
      dobDay: this.dobDay,
      dobYear: this.dobYear,
      bio: this.bio
    };

    this.changeDetector.detectChanges();
  }

  onPasswordInput(): void {
    if (!this.canTogglePasswords) {
      this.showPasswords = false;
    }
  }

  savePersonalInfo(): void {
    const cleanFirstName = this.firstName.trim();
    const cleanMiddleName = this.middleName.trim();
    const cleanLastName = this.lastName.trim();
    const cleanCountry = this.country.trim();
    const cleanDay = this.dobDay.trim();
    const cleanYear = this.dobYear.trim();
    const cleanBio = this.bio.trim();

    if (!cleanFirstName || !cleanLastName || !cleanCountry || !this.dobMonth || !cleanDay || !cleanYear) {
      this.openPopup('Missing Information', 'Please fill in all required personal details.');
      return;
    }

    if (!this.isValidDate(this.dobMonth, cleanDay, cleanYear)) {
      this.openPopup('Invalid Date of Birth', 'Please enter a valid day, month, and 4-digit year.');
      return;
    }

    const paddedDay = cleanDay.padStart(2, '0');

    this.originalProfile = {
      firstName: cleanFirstName,
      middleName: cleanMiddleName,
      lastName: cleanLastName,
      country: cleanCountry,
      dobMonth: this.dobMonth,
      dobDay: paddedDay,
      dobYear: cleanYear,
      bio: cleanBio
    };

    this.firstName = cleanFirstName;
    this.middleName = cleanMiddleName;
    this.lastName = cleanLastName;
    this.country = cleanCountry;
    this.dobDay = paddedDay;
    this.dobYear = cleanYear;
    this.bio = cleanBio;

    this.savedFirstName = cleanFirstName;
    this.savedMiddleName = cleanMiddleName;
    this.savedLastName = cleanLastName;
    this.savedBio = cleanBio;

    const updatedProfilePayload = {
      firstName: cleanFirstName,
      middleName: cleanMiddleName,
      lastName: cleanLastName,
      country: cleanCountry,
      email: this.email,
      dobMonth: this.dobMonth,
      dobDay: paddedDay,
      dobYear: cleanYear,
      bio: cleanBio
    };

    void updatedProfilePayload;

    this.openPopup('Personal Information Updated', 'Your personal information has been saved.');
  }

  discardChanges(): void {
    this.firstName = this.originalProfile.firstName;
    this.middleName = this.originalProfile.middleName;
    this.lastName = this.originalProfile.lastName;
    this.country = this.originalProfile.country;
    this.dobMonth = this.originalProfile.dobMonth;
    this.dobDay = this.originalProfile.dobDay;
    this.dobYear = this.originalProfile.dobYear;
    this.bio = this.originalProfile.bio;
  }

  updatePassword(): void {
    if (!this.currentPassword.trim() || !this.newPassword.trim() || !this.confirmPassword.trim()) {
      this.openPopup('Missing Fields', 'Please fill in current password, new password, and confirm password.');
      return;
    }

    const allRulesMet = this.passwordRules.every((rule) => rule.isValid);
    if (!allRulesMet) {
      this.openPopup('Weak Password', 'Please meet all password rules before updating.');
      return;
    }

    if (this.currentPassword === this.newPassword) {
      this.openPopup('Invalid Password', 'New password must be different from your current password.');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.openPopup('Password Mismatch', 'New password and confirm password do not match.');
      return;
    }

    this.currentPassword = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.showPasswords = false;

    this.openPopup('Password Updated', 'Your account password has been updated successfully.');
  }

  openPopup(title: string, message: string): void {
    this.popupTitle = title;
    this.popupMessage = message;
    this.isPopupOpen = true;
    this.changeDetector.detectChanges();
  }

  closePopup(): void {
    this.isPopupOpen = false;
    this.popupTitle = '';
    this.popupMessage = '';
    this.changeDetector.detectChanges();
  }

  /* ------------------------------------------------------------------------
     2.5 Date Validation Helper
     ------------------------------------------------------------------------ */
  private isValidDate(monthStr: string, dayStr: string, yearStr: string): boolean {
    if (!/^\d{2}$/.test(monthStr) || !/^\d{1,2}$/.test(dayStr) || !/^\d{4}$/.test(yearStr)) {
      return false;
    }

    const month = Number(monthStr);
    const day = Number(dayStr);
    const year = Number(yearStr);
    const currentYear = new Date().getFullYear();

    if (year < 1900 || year > currentYear || month < 1 || month > 12 || day < 1) {
      return false;
    }

    const testDate = new Date(year, month - 1, day);
    return (
      testDate.getFullYear() === year &&
      testDate.getMonth() === month - 1 &&
      testDate.getDate() === day
    );
  }
}