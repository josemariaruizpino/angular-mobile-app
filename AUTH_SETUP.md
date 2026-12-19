# Guía de Seguridad, Configuración y Publicación — Login con Google (Firebase Auth)

Esta aplicación utiliza **Firebase Authentication (OAuth 2.0 / OpenID Connect)** con defensa en profundidad, cero claves en el repositorio Git y cumplimiento de **RGPD / LOPDGDD**, **Google OAuth**, **Google Play Store** y **Apple App Store**.

---

## Arquitectura de Seguridad (4 Capas)

> **Nota importante sobre seguridad en aplicaciones Web / Móvil**:
> Ninguna clave secreta se guarda en Git. Sin embargo, en toda app frontend (Angular, React, Android o iOS), el cliente necesita conocer los identificadores del proyecto Firebase en tiempo de ejecución. Por eso la seguridad robusta en Firebase **no depende de ocultar el `firebaseConfig`**, sino de aplicar estas 4 capas obligatorias:

### Capa 1 — Cero claves en Git (`.env` + GitHub Actions Secrets)
- En desarrollo local, las variables viven en `.env` (**ignorado por Git** en `.gitignore`).
- Al ejecutar `npm start`, `npm run build` o `npm test`, el script `scripts/generate-env.mjs` genera `src/environments/environment.generated.ts` (también **ignorado por Git**).
- En producción (GitHub Pages), `.github/workflows/deploy.yml` inyecta las variables desde **GitHub Repository Secrets**:
  - Ve a tu repositorio en GitHub → **Settings → Secrets and variables → Actions → New repository secret** y añade:
    - `FIREBASE_API_KEY`
    - `FIREBASE_AUTH_DOMAIN`
    - `FIREBASE_PROJECT_ID`
    - `FIREBASE_STORAGE_BUCKET`
    - `FIREBASE_MESSAGING_SENDER_ID`
    - `FIREBASE_APP_ID`
    - `FIREBASE_MEASUREMENT_ID` *(opcional)*
    - `FIREBASE_APPCHECK_SITE_KEY` *(opcional, ver Capa 3)*
    - `APP_CONTACT_EMAIL` *(tu correo real de privacidad)*

### Capa 2 — Restricción estricta de la API Key en Google Cloud Console (Muy Importante)
1. Entra en [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials) (selecciona tu proyecto `tcg-world-f9c57`).
2. Haz clic en **Browser key (auto created by Firebase)**.
3. En **Application restrictions**, elige **Websites** y limita únicamente a tus orígenes autorizados:
   - `https://josemariaruizpino.github.io/*`
   - `http://localhost:4200/*` *(solo si desarrollas en local)*
   - `https://tu-dominio.com/*` *(si añades dominio propio)*
4. En **API restrictions**, elige **Restrict key** y permite **únicamente**:
   - `Identity Toolkit API`
   - `Token Service API`
   - `Firebase Installations API` *(si activas App Check)*
   - `Cloud Firestore API` *(cuando añadas favoritos en Firestore)*
5. Guarda. Así, aunque alguien inspeccione el bundle del navegador, la clave **no puede usarse en otros dominios ni contra otras APIs de Google Cloud**.

### Capa 3 — Firebase App Check (Protección Anti-Bots y Anti-Abuso)
La app ya soporta **Firebase App Check** de forma automática en `AuthService`:
1. En Firebase Console → **App Check → Apps**, registra tu app web con **reCAPTCHA v3** (en Android usarás **Play Integrity** y en iOS **App Attest**).
2. Añade la *Site Key* pública de reCAPTCHA v3 en `.env` y en el Secret de GitHub `FIREBASE_APPCHECK_SITE_KEY`.
3. Cuando verifiques tráfico legítimo, activa **Enforce** en Firebase Console para rechazar peticiones de scripts o clientes no autorizados.

### Capa 4 — Proveedores, Dominios Autorizados y Reglas de Seguridad de Firestore
1. En Firebase Console → **Authentication → Sign-in method**:
   - Activa **Google**.
   - Activa **Correo electrónico/contraseña (Email/Password)** para permitir el registro e inicio de sesión clásico.
   - *(Seguridad de credenciales)*: Las contraseñas **nunca** se guardan en texto plano ni en Cloud Firestore. Firebase Authentication las transmite por TLS/HTTPS y las almacena en servidor usando **scrypt** modificado con *salt* criptográfico único por usuario y clave de proyecto gestionada por Google Cloud.
   - *(Opcional recomendado)*: En **Authentication → Settings → User actions**, mantén activada **Email enumeration protection** para impedir que terceros comprueben qué emails existen registrados.
2. En **Authentication → Settings → Authorized domains**: deja únicamente `localhost` y `josemariaruizpino.github.io` (o tu dominio).
3. Cuando actives **Cloud Firestore** para guardar mazos favoritos y juego predeterminado, aplica estas **Reglas de Seguridad** (aislamiento estricto por usuario autenticado):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## Publicación en Google OAuth, Google Play Store y Apple App Store

1. **Google OAuth Consent Screen** (Google Cloud Console):
   - Scopes: solo los básicos (`openid`, `email`, `profile`).
   - Privacy Policy URL: `https://<tu-dominio>/privacy`
   - Terms of Service URL: `https://<tu-dominio>/terms`
2. **Google Play Store**:
   - **Data Safety**: declara *Nombre*, *Email* e *ID de usuario* (opcionales, cifrados en tránsito, solo para funcionalidad de cuenta).
   - **Eliminación de cuenta**: disponible en la app en **Ajustes → Cuenta y Privacidad → Eliminar cuenta** (con reautenticación segura y borrado real en Firebase Auth).
3. **Apple App Store (iOS)**:
   - **Guideline 4.8**: al ofrecer Google Sign-In en iOS, Apple exige incluir también **Sign in with Apple** (`OAuthProvider('apple.com')` en Firebase Auth al empaquetar con Capacitor).
   - **Guideline 5.1.1**: cumplido gracias al botón **«Continuar como invitado»** y al borrado de cuenta en Ajustes.
