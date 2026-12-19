import { Injectable, computed, signal } from '@angular/core';
import type { FirebaseApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import { environment } from '../../../environments/environment';
import { AuthErrorKey, AuthUser } from '../models/auth.model';

const GUEST_STORAGE_KEY = 'fdp_guest_mode';
/**
 * MODO PRUEBA (solo sin Firebase configurado, p. ej. en local): cualquier dato en el
 * login crea un usuario ficticio en este navegador para poder probar el flujo de cuenta.
 */
const DEV_USER_KEY = 'fdp_dev_user';

function isValidFirebaseConfig(): boolean {
  const cfg = environment.firebase;
  return Boolean(
    cfg.apiKey &&
      cfg.authDomain &&
      cfg.projectId &&
      cfg.appId &&
      !cfg.apiKey.startsWith('YOUR_') &&
      !cfg.projectId.startsWith('YOUR_') &&
      !cfg.appId.startsWith('YOUR_')
  );
}

function mapFirebaseUser(fbUser: User): AuthUser {
  const providerId = fbUser.providerData[0]?.providerId ?? 'password';
  return {
    uid: fbUser.uid,
    displayName: fbUser.displayName,
    email: fbUser.email,
    photoURL: fbUser.photoURL,
    providerId,
    createdAt: fbUser.metadata.creationTime ?? null,
    lastSignInAt: fbUser.metadata.lastSignInTime ?? null
  };
}

function extractFirebaseErrorCode(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code?: unknown }).code)
    : undefined;
}

function mapFirebaseErrorCode(code: string | undefined): AuthErrorKey {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'auth.error.popupClosed';
    case 'auth/popup-blocked':
      return 'auth.error.popupBlocked';
    case 'auth/network-request-failed':
      return 'auth.error.network';
    case 'auth/unauthorized-domain':
      return 'auth.error.unauthorizedDomain';
    case 'auth/operation-not-allowed':
      return 'auth.error.operationNotAllowed';
    case 'auth/requires-recent-login':
      return 'auth.error.requiresRecentLogin';
    case 'auth/invalid-email':
      return 'auth.error.invalidEmail';
    case 'auth/email-already-in-use':
      return 'auth.error.emailInUse';
    case 'auth/weak-password':
      return 'auth.error.weakPassword';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'auth.error.invalidCredentials';
    case 'auth/too-many-requests':
      return 'auth.error.tooManyRequests';
    case 'auth/user-disabled':
      return 'auth.error.userDisabled';
    default:
      return 'auth.error.generic';
  }
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly _user = signal<AuthUser | null>(null);
  private readonly _isGuest = signal<boolean>(this.readGuestFlag());
  private readonly _isLoading = signal<boolean>(false);
  private readonly _isConfigured = signal<boolean>(isValidFirebaseConfig());
  private readonly _isInitializing = signal<boolean>(this._isConfigured());
  private readonly _errorKey = signal<AuthErrorKey | null>(null);

  private firebaseApp: FirebaseApp | null = null;
  private firebaseAuth: Auth | null = null;
  private initPromise: Promise<void>;

  readonly user = this._user.asReadonly();
  readonly isGuest = this._isGuest.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isConfigured = this._isConfigured.asReadonly();
  readonly isInitializing = this._isInitializing.asReadonly();
  readonly errorKey = this._errorKey.asReadonly();

  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly isPasswordUser = computed(() => this._user()?.providerId === 'password');
  readonly hasEnteredApp = computed(() => this._user() !== null || this._isGuest());
  readonly userInitials = computed(() => {
    const u = this._user();
    if (!u) return '?';
    const source = u.displayName || u.email || 'U';
    const parts = source.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    // Un solo nombre: su inicial (Pablo -> P)
    return source.trim().charAt(0).toUpperCase();
  });

  /** true cuando el login es simulado (sin Firebase). */
  readonly isMockAuth = computed(() => !this._isConfigured());

  constructor() {
    if (!this._isConfigured()) {
      this._user.set(this.readDevUser());
    }
    this.initPromise = this._isConfigured() ? this.initializeFirebaseAuth() : Promise.resolve();
  }

  async waitForInit(): Promise<void> {
    await this.initPromise;
  }

  private async initializeFirebaseAuth(): Promise<void> {
    try {
      const [{ initializeApp, getApps, getApp }, authMod] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth')
      ]);

      this.firebaseApp =
        getApps().length > 0 ? getApp() : initializeApp(environment.firebase);

      // Protección anti-abuso (Firebase App Check con reCAPTCHA v3) cuando está configurada
      if (environment.appCheckSiteKey) {
        try {
          const appCheckMod = await import('firebase/app-check');
          appCheckMod.initializeAppCheck(this.firebaseApp, {
            provider: new appCheckMod.ReCaptchaV3Provider(environment.appCheckSiteKey),
            isTokenAutoRefreshEnabled: true
          });
        } catch {
          // No bloquea la autenticación si el navegador bloquea scripts de terceros
        }
      }

      this.firebaseAuth = authMod.getAuth(this.firebaseApp);
      this.firebaseAuth.useDeviceLanguage();

      await authMod.setPersistence(this.firebaseAuth, authMod.browserLocalPersistence);

      await new Promise<void>((resolve) => {
        let resolved = false;
        authMod.onAuthStateChanged(this.firebaseAuth!, (fbUser) => {
          if (fbUser) {
            this._user.set(mapFirebaseUser(fbUser));
            this.writeGuestFlag(false);
          } else {
            this._user.set(null);
          }
          if (!resolved) {
            resolved = true;
            this._isInitializing.set(false);
            resolve();
          }
        });
      });
    } catch {
      this._isInitializing.set(false);
    }
  }

  async signInWithGoogle(): Promise<boolean> {
    this._errorKey.set(null);

    if (!this._isConfigured()) {
      // Modo prueba: entra con un usuario ficticio de Google
      this.signInDevUser('Usuario de prueba', 'prueba@gmail.com', 'google.com');
      return true;
    }

    this._isLoading.set(true);
    try {
      await this.initPromise;
      if (!this.firebaseAuth) {
        this._errorKey.set('auth.error.generic');
        return false;
      }

      const authMod = await import('firebase/auth');
      const provider = new authMod.GoogleAuthProvider();
      // Principio de minimización de datos (RGPD): solo scopes básicos (openid, email, profile)
      provider.setCustomParameters({ prompt: 'select_account' });

      const credential = await authMod.signInWithPopup(this.firebaseAuth, provider);
      this._user.set(mapFirebaseUser(credential.user));
      this.writeGuestFlag(false);
      return true;
    } catch (err: unknown) {
      this._errorKey.set(mapFirebaseErrorCode(extractFirebaseErrorCode(err)));
      return false;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Registro estándar con email y contraseña a través de Firebase Authentication.
   * Firebase transmite las credenciales sobre TLS y almacena la contraseña con hash scrypt + salt único en servidor.
   */
  async registerWithEmail(email: string, password: string): Promise<boolean> {
    this._errorKey.set(null);

    if (!this._isConfigured()) {
      this._errorKey.set('auth.error.notConfigured');
      return false;
    }

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      this._errorKey.set('auth.error.invalidCredentials');
      return false;
    }

    this._isLoading.set(true);
    try {
      await this.initPromise;
      if (!this.firebaseAuth) {
        this._errorKey.set('auth.error.generic');
        return false;
      }

      const authMod = await import('firebase/auth');
      const credential = await authMod.createUserWithEmailAndPassword(
        this.firebaseAuth,
        normalizedEmail,
        password
      );
      this._user.set(mapFirebaseUser(credential.user));
      this.writeGuestFlag(false);
      return true;
    } catch (err: unknown) {
      this._errorKey.set(mapFirebaseErrorCode(extractFirebaseErrorCode(err)));
      return false;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Inicio de sesión con email y contraseña registrados en Firebase Authentication.
   */
  async signInWithEmail(email: string, password: string): Promise<boolean> {
    this._errorKey.set(null);

    if (!this._isConfigured()) {
      this._errorKey.set('auth.error.notConfigured');
      return false;
    }

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      this._errorKey.set('auth.error.invalidCredentials');
      return false;
    }

    this._isLoading.set(true);
    try {
      await this.initPromise;
      if (!this.firebaseAuth) {
        this._errorKey.set('auth.error.generic');
        return false;
      }

      const authMod = await import('firebase/auth');
      const credential = await authMod.signInWithEmailAndPassword(
        this.firebaseAuth,
        normalizedEmail,
        password
      );
      this._user.set(mapFirebaseUser(credential.user));
      this.writeGuestFlag(false);
      return true;
    } catch (err: unknown) {
      this._errorKey.set(mapFirebaseErrorCode(extractFirebaseErrorCode(err)));
      return false;
    } finally {
      this._isLoading.set(false);
    }
  }

  async sendPasswordReset(email: string): Promise<boolean> {
    this._errorKey.set(null);

    if (!this._isConfigured()) {
      this._errorKey.set('auth.error.notConfigured');
      return false;
    }

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      this._errorKey.set('auth.error.invalidEmail');
      return false;
    }

    this._isLoading.set(true);
    try {
      await this.initPromise;
      if (!this.firebaseAuth) {
        this._errorKey.set('auth.error.generic');
        return false;
      }

      const authMod = await import('firebase/auth');
      await authMod.sendPasswordResetEmail(this.firebaseAuth, normalizedEmail);
      return true;
    } catch (err: unknown) {
      this._errorKey.set(mapFirebaseErrorCode(extractFirebaseErrorCode(err)));
      return false;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Actualiza nombre, foto y (opcional) contraseña del perfil.
   * En modo de prueba se guarda en este dispositivo. Con Firebase se usa updateProfile/updatePassword;
   * la foto real necesitará Firebase Storage (de momento solo se acepta una URL corta).
   */
  async updateProfileData(changes: { displayName: string; photoURL: string | null; password?: string }): Promise<boolean> {
    const current = this._user();
    if (!current) return false;
    this._errorKey.set(null);

    if (!this._isConfigured()) {
      const next: AuthUser = { ...current, displayName: changes.displayName, photoURL: changes.photoURL };
      this._user.set(next);
      this.writeDevUser(next);
      return true;
    }

    this._isLoading.set(true);
    try {
      await this.initPromise;
      const fbUser = this.firebaseAuth?.currentUser;
      if (!fbUser) return false;
      const authMod = await import('firebase/auth');
      const photo = changes.photoURL && changes.photoURL.length < 2000 ? changes.photoURL : fbUser.photoURL;
      await authMod.updateProfile(fbUser, { displayName: changes.displayName, photoURL: photo });
      if (changes.password) {
        await authMod.updatePassword(fbUser, changes.password);
      }
      this._user.set(mapFirebaseUser(fbUser));
      return true;
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : undefined;
      this._errorKey.set(mapFirebaseErrorCode(code));
      return false;
    } finally {
      this._isLoading.set(false);
    }
  }

  private signInDevUser(name: string, email: string, providerId: string): void {
    this._errorKey.set(null);
    const cleanEmail = email.trim() || 'prueba@ejemplo.com';
    const now = new Date().toUTCString();
    const user: AuthUser = {
      uid: 'dev-' + cleanEmail.toLowerCase(),
      displayName: name.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      photoURL: null,
      providerId,
      createdAt: now,
      lastSignInAt: now
    };
    this._user.set(user);
    this.writeDevUser(user);
    this.writeGuestFlag(false);
  }

  private readDevUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(DEV_USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }

  private writeDevUser(user: AuthUser | null): void {
    try {
      if (user) {
        localStorage.setItem(DEV_USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(DEV_USER_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  continueAsGuest(): void {
    this._errorKey.set(null);
    this.writeGuestFlag(true);
  }

  async signOut(): Promise<void> {
    this._errorKey.set(null);
    this._isLoading.set(true);
    try {
      if (this.firebaseAuth) {
        const authMod = await import('firebase/auth');
        await authMod.signOut(this.firebaseAuth);
      }
      this._user.set(null);
      this.writeDevUser(null);
      this.writeGuestFlag(false);
    } catch {
      this._errorKey.set('auth.error.generic');
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Derecho de supresión (RGPD Art. 17) y política de eliminación de cuentas de Google Play / App Store.
   * Reautentica de forma segura (Google popup o credencial de contraseña) si Firebase exige login reciente.
   */
  async deleteAccount(password?: string): Promise<boolean> {
    this._errorKey.set(null);
    if (!this.firebaseAuth || !this.firebaseAuth.currentUser) {
      return false;
    }

    this._isLoading.set(true);
    try {
      const authMod = await import('firebase/auth');
      const currentUser = this.firebaseAuth.currentUser;
      const isPassword = currentUser.providerData.some((p) => p.providerId === 'password');

      try {
        await authMod.deleteUser(currentUser);
      } catch (err: unknown) {
        const code = extractFirebaseErrorCode(err);
        if (code === 'auth/requires-recent-login') {
          if (isPassword) {
            if (!password || !currentUser.email) {
              this._errorKey.set('auth.error.requiresRecentLogin');
              return false;
            }
            const cred = authMod.EmailAuthProvider.credential(currentUser.email, password);
            await authMod.reauthenticateWithCredential(currentUser, cred);
            await authMod.deleteUser(currentUser);
          } else {
            const provider = new authMod.GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });
            await authMod.reauthenticateWithPopup(currentUser, provider);
            await authMod.deleteUser(currentUser);
          }
        } else {
          throw err;
        }
      }

      this._user.set(null);
      this.writeGuestFlag(false);
      return true;
    } catch (err: unknown) {
      this._errorKey.set(mapFirebaseErrorCode(extractFirebaseErrorCode(err)));
      return false;
    } finally {
      this._isLoading.set(false);
    }
  }

  clearLocalData(): void {
    this.writeGuestFlag(false);
    try {
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  clearError(): void {
    this._errorKey.set(null);
  }

  private readGuestFlag(): boolean {
    try {
      return localStorage.getItem(GUEST_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  private writeGuestFlag(value: boolean): void {
    this._isGuest.set(value);
    try {
      if (value) {
        localStorage.setItem(GUEST_STORAGE_KEY, '1');
      } else {
        localStorage.removeItem(GUEST_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
}
