export interface GeneralSettingsValues {
  platformMasterName: string;
  globalTimezone: string;
  dataRetentionPeriod: string;
  primaryAlertEmail: string;
  maintenanceBreakMode: boolean;
  apiGatewayRateLimit: string;
  maxTenancyIsolationDbs: string;
  autoSuspendInactivePipelines: boolean;
}

export interface SettingsSection {
  label: string;
  href: string;
}

export interface SecuritySettingsValues {
  sessionTimeoutMinutes: string;
  maxLoginAttempts: string;
  lockoutDurationMinutes: string;
  enforceMfa: boolean;
  passwordMinLength: string;
  passwordExpiryDays: string;
  requireUppercase: boolean;
  requireNumbers: boolean;
  requireSpecialSymbols: boolean;
  allowedIps: string[];
  corsAllowedOrigins: string;
}

export type ApiKeyStatus = "active" | "expired";

export interface ApiKey {
  id: string;
  name: string;
  token: string;
  permissions: string;
  created: string;
  expiry: string;
  status: ApiKeyStatus;
}

export interface ApiKeyScope {
  id: string;
  label: string;
}

export interface GenerateApiKeyFormValues {
  keyName: string;
  scopes: string[];
  expirationDays: string;
}

export type EmailNotificationId =
  | "new-tenant"
  | "tenant-suspension"
  | "device-offline"
  | "daily-attendance"
  | "system-error";

export interface EmailNotificationSetting {
  recipient: string;
  enabled: boolean;
}

export interface NotificationSettingsValues {
  email: Record<EmailNotificationId, EmailNotificationSetting>;
  webhookUrl: string;
  webhookSecret: string;
  webhookEvents: string[];
  inApp: {
    lowAttendanceAlert: boolean;
    deviceSyncFailure: boolean;
    storageWarning: boolean;
    licenseExpiryReminder: boolean;
  };
}

/* ---------- Settings & Preferences tabs ---------- */

export interface CompanySettingsValues {
  companyName: string;
  primaryIndustry: string;
  contactEmail: string;
  phone: string;
  headquarters: string;
  timezone: string;
  shiftOpsStart: string;
  shiftOpsEnd: string;
}

export interface AttendanceSettingsValues {
  factoryMode: boolean;
  fieldMode: boolean;
  duplicateWindow: string;
  defaultShiftStart: string;
  defaultShiftEnd: string;
  gracePeriod: string;
  maxOfflineStorage: string;
  autoSyncOnReconnect: boolean;
}

export type AuthLevelId = "level-1" | "level-2" | "level-3" | "level-4";

export interface AuthLevel {
  id: AuthLevelId;
  title: string;
  description: string;
}

export interface VerificationSettingsValues {
  enabledLevels: Record<AuthLevelId, boolean>;
  minConfidence: number;
  fakeGpsDetection: boolean;
  abnormalPatternAudits: boolean;
}

export type AlertId =
  | "lateArrival"
  | "absentee"
  | "earlyDeparture"
  | "verificationFailures"
  | "suspiciousActivity"
  | "fakeGpsDetection"
  | "cloudSyncFailure"
  | "deviceOffline"
  | "dailySummaryEmail"
  | "weeklyInsights";

export interface AlertGroupDef {
  id: string;
  title: string;
  alerts: { id: AlertId; label: string; description: string }[];
}

export interface NotificationTabValues {
  alerts: Record<AlertId, boolean>;
  emailRecipients: string;
}

export interface AdminProfileValues {
  fullName: string;
  email: string;
  phone: string;
  assignedHq: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  twoFactor: boolean;
}
