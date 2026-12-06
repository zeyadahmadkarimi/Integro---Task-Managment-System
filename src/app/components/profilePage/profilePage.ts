import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import {
  ApiUserProfile,
  TaskService,
  UpdateUserProfilePayload
} from '../../services/task.service';
import { ThemeService } from '../../services/theme.service';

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

export type ProfileData = ApiUserProfile;

/* ==========================================================================
2. Component Definition
   ========================================================================== */
@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profilePage.html',
  styleUrls: ['./profilePage.css']
})
export class ProfileComponent implements OnInit {
  @Input() activeUserId: number | null = null;
  @Input() activeUserEmail = '';

  private readonly sessionStorageKey = 'integro_active_user';

  /* ------------------------------------------------------------------------
     2.1 Account Metadata, Preferences & Summary State
     ------------------------------------------------------------------------ */
  userId: number | null = null;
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

  isLoadingProfile = false;
  isSavingProfile = false;
  isUpdatingPassword = false;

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

  constructor(
    private taskService: TaskService,
    private changeDetector: ChangeDetectorRef,
    private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }
    this.fetchLoggedInUserProfile();
  }

  private readStoredActiveUser(): { id: number | null; email: string } {
    try {
      const raw =
        sessionStorage.getItem(this.sessionStorageKey) ||
        localStorage.getItem(this.sessionStorageKey);
      if (!raw) return { id: null, email: '' };
      const parsed = JSON.parse(raw);
      const idNum = Number(parsed?.id);
      return {
        id: Number.isFinite(idNum) && idNum > 0 ? idNum : null,
        email: typeof parsed?.email === 'string' ? parsed.email.trim() : ''
      };
    } catch {
      return { id: null, email: '' };
    }
  }

  private resolveTargetUser(): { id: number | null; email: string } {
    const stored = this.readStoredActiveUser();
    const resolvedId = stored.id ?? this.activeUserId;
    const resolvedEmail = (stored.email || this.activeUserEmail || '').trim();
    return { id: resolvedId, email: resolvedEmail };
  }

  private resetProfileState(): void {
    this.userId = null;
    this.memberSince = '';
    this.lastLoginIp = '';
    this.lastLoginLocation = '';
    this.lastLoginTime = '';

    this.notifyTaskReminders = false;
    this.notifySecurityAlerts = false;
    this.notifyProductUpdates = false;

    this.savedFirstName = '';
    this.savedMiddleName = '';
    this.savedLastName = '';
    this.savedEmail = '';
    this.savedBio = '';

    this.firstName = '';
    this.middleName = '';
    this.lastName = '';
    this.country = '';
    this.email = '';
    this.dobMonth = '';
    this.dobDay = '';
    this.dobYear = '';
    this.bio = '';

    this.originalProfile = {
      firstName: '',
      middleName: '',
      lastName: '',
      country: '',
      dobMonth: '',
      dobDay: '',
      dobYear: '',
      bio: ''
    };
  }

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
     2.4 DB Fetch, Load, Save, Discard & Password Handlers
     ------------------------------------------------------------------------ */
  fetchLoggedInUserProfile(): void {
    this.resetProfileState();
    const { id, email } = this.resolveTargetUser();

    if (!id && !email) {
      this.isLoadingProfile = false;
      this.changeDetector.detectChanges();
      return;
    }

    this.isLoadingProfile = true;

    this.taskService.getUserProfile(id, email).subscribe({
      next: (dbProfile: ApiUserProfile) => {
        this.isLoadingProfile = false;
        if (dbProfile) {
          this.loadProfileFromDb(dbProfile);
        }
        this.changeDetector.detectChanges();
      },
      error: (err: unknown) => {
        console.error('Failed to fetch profile from DB:', err);
        this.isLoadingProfile = false;
        this.openPopup('Load Failed', 'Could not load profile details from the database.');
        this.changeDetector.detectChanges();
      }
    });
  }

  loadProfileFromDb(profileData: ApiUserProfile): void {
    this.userId = profileData.id ?? this.userId;

    this.firstName = (profileData.firstName ?? '').trim();
    this.middleName = (profileData.middleName ?? '').trim();
    this.lastName = (profileData.lastName ?? '').trim();
    this.country = (profileData.country ?? '').trim();
    this.email = (profileData.email ?? '').trim();

    const parsedDob = this.extractDobParts(profileData);
    this.dobMonth = parsedDob.month;
    this.dobDay = parsedDob.day;
    this.dobYear = parsedDob.year;

    this.bio = (profileData.bio ?? '').trim();
    this.memberSince = (profileData.memberSince ?? '').trim();

    this.notifyTaskReminders = Boolean(profileData.notifyTaskReminders);
    this.notifySecurityAlerts = Boolean(profileData.notifySecurityAlerts);
    this.notifyProductUpdates = Boolean(profileData.notifyProductUpdates);

    this.lastLoginIp = (profileData.lastLoginIp ?? '').trim();
    this.lastLoginLocation = (profileData.lastLoginLocation ?? '').trim();
    this.lastLoginTime = (profileData.lastLoginTime ?? '').trim();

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

  onPreferencesChange(): void {
    const target = this.resolveTargetUser();
    const effectiveId = this.userId ?? target.id;
    const effectiveEmail = (this.email || target.email).trim();

    if (!effectiveEmail && !effectiveId) {
      return;
    }

    const payload: UpdateUserProfilePayload = {
      id: effectiveId,
      email: effectiveEmail,
      firstName: this.firstName.trim() || this.savedFirstName,
      middleName: this.middleName.trim() || this.savedMiddleName,
      lastName: this.lastName.trim() || this.savedLastName,
      country: this.country.trim() || 'India',
      dobDay: this.dobDay.trim(),
      dobMonth: this.dobMonth.trim(),
      dobYear: this.dobYear.trim(),
      dob:
        this.dobDay && this.dobMonth && this.dobYear
          ? `${this.dobDay.padStart(2, '0')}-${this.dobMonth}-${this.dobYear}`
          : '',
      bio: this.bio.trim(),
      receiveOffers: this.notifyProductUpdates
    };

    this.taskService.updateUserProfile(payload).subscribe({
      error: (err: unknown) => {
        console.error('Failed to update notification preferences in DB:', err);
      }
    });
  }

  onPasswordInput(): void {
    if (!this.canTogglePasswords) {
      this.showPasswords = false;
    }
  }

  savePersonalInfo(): void {
    const target = this.resolveTargetUser();
    const effectiveId = this.userId ?? target.id;
    const effectiveEmail = (this.email || target.email).trim();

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
    const formattedDob = `${paddedDay}-${this.dobMonth}-${cleanYear}`;

    const updatedProfilePayload: UpdateUserProfilePayload = {
      id: effectiveId,
      email: effectiveEmail,
      firstName: cleanFirstName,
      middleName: cleanMiddleName,
      lastName: cleanLastName,
      country: cleanCountry,
      dob: formattedDob,
      dobDay: paddedDay,
      dobMonth: this.dobMonth,
      dobYear: cleanYear,
      bio: cleanBio,
      receiveOffers: this.notifyProductUpdates
    };

    this.isSavingProfile = true;

    this.taskService.updateUserProfile(updatedProfilePayload).subscribe({
      next: (savedResponse: ApiUserProfile) => {
        this.isSavingProfile = false;

        if (savedResponse && typeof savedResponse === 'object' && 'firstName' in savedResponse) {
          this.loadProfileFromDb(savedResponse);
        } else {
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
        }

        this.openPopup(
          'Personal Information Updated',
          'Your personal details and bio have been saved to the database.'
        );
        this.changeDetector.detectChanges();
      },
      error: (err: unknown) => {
        console.error('Save profile error:', err);
        this.isSavingProfile = false;
        this.openPopup(
          'Save Failed',
          'Could not save personal information to the database. Please try again.'
        );
        this.changeDetector.detectChanges();
      }
    });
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
    const target = this.resolveTargetUser();
    const effectiveId = this.userId ?? target.id;
    const effectiveEmail = (this.email || target.email).trim();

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

    this.isUpdatingPassword = true;

    this.taskService
      .changePassword({
        id: effectiveId,
        email: effectiveEmail,
        currentPassword: this.currentPassword,
        newPassword: this.newPassword
      })
      .subscribe({
        next: () => {
          this.isUpdatingPassword = false;
          this.currentPassword = '';
          this.newPassword = '';
          this.confirmPassword = '';
          this.showPasswords = false;
          this.openPopup('Password Updated', 'Your account password has been updated in the database.');
          this.changeDetector.detectChanges();
        },
        error: (err: unknown) => {
          console.error('Update password error:', err);
          this.isUpdatingPassword = false;
          this.openPopup('Update Failed', 'Could not update password. Please check your current password.');
          this.changeDetector.detectChanges();
        }
      });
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
     2.5 Date Parsing & Validation Helpers
     ------------------------------------------------------------------------ */
  private extractDobParts(data: ApiUserProfile): { month: string; day: string; year: string } {
    let month = String(data.dobMonth ?? '').trim();
    let day = String(data.dobDay ?? '').trim();
    let year = String(data.dobYear ?? '').trim();

    if (month && /^\d{1,2}$/.test(month)) {
      month = month.padStart(2, '0');
    }
    if (day && /^\d{1,2}$/.test(day)) {
      day = day.padStart(2, '0');
    }

    const combinedDob = String(data.dob ?? '').trim();
    if ((!month || !day || !year) && combinedDob) {
      const ddMmMatch = combinedDob.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
      const isoMatch = combinedDob.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

      if (ddMmMatch) {
        day = day || ddMmMatch[1].padStart(2, '0');
        month = month || ddMmMatch[2].padStart(2, '0');
        year = year || ddMmMatch[3];
      } else if (isoMatch) {
        year = year || isoMatch[1];
        month = month || isoMatch[2].padStart(2, '0');
        day = day || isoMatch[3].padStart(2, '0');
      }
    }

    return { month, day, year };
  }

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