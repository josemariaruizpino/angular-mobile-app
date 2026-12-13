export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface AppEnvironment {
  production: boolean;
  appName: string;
  contactEmail: string;
  appCheckSiteKey: string;
  firebase: FirebaseWebConfig;
}
