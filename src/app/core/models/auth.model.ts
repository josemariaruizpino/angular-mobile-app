export interface AuthUser {
  readonly uid: string;
  readonly displayName: string | null;
  readonly email: string | null;
  readonly photoURL: string | null;
  readonly providerId: string;
  readonly createdAt: string | null;
  readonly lastSignInAt: string | null;
}

export type AuthErrorKey =
  | 'auth.error.notConfigured'
  | 'auth.error.popupClosed'
  | 'auth.error.popupBlocked'
  | 'auth.error.network'
  | 'auth.error.unauthorizedDomain'
  | 'auth.error.operationNotAllowed'
  | 'auth.error.requiresRecentLogin'
  | 'auth.error.invalidEmail'
  | 'auth.error.emailInUse'
  | 'auth.error.weakPassword'
  | 'auth.error.invalidCredentials'
  | 'auth.error.tooManyRequests'
  | 'auth.error.userDisabled'
  | 'auth.error.generic';
