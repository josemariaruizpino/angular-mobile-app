import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LanguageService } from '../../core/services/language.service';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-privacy-policy',
  standalone: true,
  imports: [RouterLink, BackLinkComponent, IconComponent, TranslatePipe],
  template: `
    <div class="mobile-container legal-page">
      <app-back-link link="/welcome" [target]="appName" />

      <header class="legal-header">
        <span class="legal-tag">RGPD / LOPDGDD • GOOGLE OAUTH</span>
        <h1 class="legal-title">{{ 'legal.privacyTitle' | t }}</h1>
        <p class="legal-meta">{{ 'legal.lastUpdated' | t }}: 2026-12-12</p>
      </header>

      @if (languageService.lang() === 'es') {
        <article class="legal-article">
          <section class="legal-section">
            <h2>1. Responsable del tratamiento</h2>
            <p>
              La aplicación <strong>{{ appName }}</strong> es operada como proyecto de guías competitivas
              de juegos de cartas coleccionables (TCG). Para cualquier consulta sobre privacidad o ejercicio
              de derechos puedes contactar en:
              <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>.
            </p>
          </section>

          <section class="legal-section">
            <h2>2. Datos que recopilamos (minimización de datos)</h2>
            <ul>
              <li>
                <strong>Si accedes como invitado:</strong> no recopilamos ningún dato personal identificable.
                Solo guardamos localmente en tu dispositivo preferencias técnicas (idioma, tema claro/oscuro y
                preferencia de modo invitado).
              </li>
              <li>
                <strong>Si inicias sesión con Google (Firebase Authentication):</strong> solicitamos únicamente
                los permisos básicos de perfil (<code>openid</code>, <code>email</code>, <code>profile</code>):
                identificador único (UID), nombre para mostrar, dirección de correo electrónico y URL de avatar.
                Nunca solicitamos acceso a tu Google Drive, Gmail, contactos ni calendario.
              </li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>3. Finalidad y base jurídica (Art. 6 RGPD)</h2>
            <ul>
              <li>
                <strong>Autenticación y personalización:</strong> permitirte acceder a tu cuenta y sincronizar
                funcionalidades como mazos favoritos y juego predeterminado (ejecución del servicio y consentimiento).
              </li>
              <li>
                <strong>Seguridad de la sesión:</strong> mantener tu sesión autenticada mediante tokens seguros
                gestionados por Firebase Authentication.
              </li>
              <li>
                <strong>Cero publicidad ni venta de datos:</strong> no vendemos, alquilamos ni cedemos tus datos
                personales a terceros con fines publicitarios o de perfilado comercial.
              </li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>4. Uso limitado de datos de Google API</h2>
            <p>
              El uso y la transferencia de la información recibida de las API de Google por parte de
              <strong>{{ appName }}</strong> cumplen estrictamente la
              <em>Política de Datos de Usuario de los Servicios API de Google</em>, incluidos los requisitos de Uso Limitado.
            </p>
          </section>

          <section class="legal-section">
            <h2>5. Encargados del tratamiento y seguridad</h2>
            <p>
              La autenticación se procesa mediante <strong>Google Firebase Authentication</strong> bajo cifrado
              en tránsito (HTTPS/TLS) y estándares OAuth 2.0 / OpenID Connect. No almacenamos contraseñas ni
              tokens de acceso sin cifrar en el almacenamiento local del navegador.
            </p>
          </section>

          <section class="legal-section">
            <h2>6. Conservación y eliminación de cuenta</h2>
            <p>
              Conservamos tu cuenta mientras permanezca activa. Puedes <strong>eliminar tu cuenta y todos tus datos
              asociados de forma inmediata e irreversible</strong> en cualquier momento desde
              <a routerLink="/settings">Ajustes → Cuenta y Privacidad → Eliminar cuenta</a>, o escribiendo a
              <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>.
            </p>
          </section>

          <section class="legal-section">
            <h2>7. Tus derechos (RGPD / LOPDGDD)</h2>
            <p>
              Tienes derecho a acceder, rectificar y suprimir tus datos, limitar u oponerte a su tratamiento,
              solicitar su portabilidad y presentar una reclamación ante la Agencia Española de Protección de
              Datos (AEPD) o tu autoridad europea de control.
            </p>
          </section>
        </article>
      } @else {
        <article class="legal-article">
          <section class="legal-section">
            <h2>1. Data Controller</h2>
            <p>
              <strong>{{ appName }}</strong> is operated as a competitive Trading Card Game (TCG) metagame
              and sideboard guide application. For any privacy inquiries or data rights requests, contact:
              <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>.
            </p>
          </section>

          <section class="legal-section">
            <h2>2. Data We Collect (Data Minimization)</h2>
            <ul>
              <li>
                <strong>Guest Mode:</strong> We do not collect any personally identifiable information. Only
                technical preferences (language, light/dark theme, guest mode flag) are stored locally on your device.
              </li>
              <li>
                <strong>Google Sign-In (Firebase Authentication):</strong> We request only basic identity scopes
                (<code>openid</code>, <code>email</code>, <code>profile</code>): unique user ID (UID), display name,
                email address, and profile picture URL. We never request access to Google Drive, Gmail, contacts,
                or calendar.
              </li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>3. Purpose and Legal Basis (GDPR Art. 6)</h2>
            <ul>
              <li>
                <strong>Authentication & Personalization:</strong> To sign you in and enable synced user features
                such as favorite decks and default game preferences (service performance and user consent).
              </li>
              <li>
                <strong>Session Security:</strong> To securely manage your login session via Firebase Authentication.
              </li>
              <li>
                <strong>No Ads or Data Selling:</strong> We never sell, rent, or share your personal data with
                third parties for advertising or profiling.
              </li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>4. Google API Services User Data Policy</h2>
            <p>
              <strong>{{ appName }}</strong>'s use and transfer of information received from Google APIs strictly
              adheres to the <em>Google API Services User Data Policy</em>, including the Limited Use requirements.
            </p>
          </section>

          <section class="legal-section">
            <h2>5. Data Processors & Security</h2>
            <p>
              Authentication is processed by <strong>Google Firebase Authentication</strong> using HTTPS/TLS
              encryption and OAuth 2.0 / OpenID Connect standards. We never store passwords or raw OAuth access
              tokens in browser local storage.
            </p>
          </section>

          <section class="legal-section">
            <h2>6. Data Retention & Account Deletion</h2>
            <p>
              We retain your account while it remains active. You can <strong>permanently delete your account
              and associated data immediately</strong> at any time from
              <a routerLink="/settings">Settings → Account & Privacy → Delete Account</a>, or by emailing
              <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>.
            </p>
          </section>

          <section class="legal-section">
            <h2>7. Your Rights (GDPR)</h2>
            <p>
              You have the right to access, rectify, or erase your personal data, restrict or object to processing,
              request data portability, and lodge a complaint with your local Data Protection Authority.
            </p>
          </section>
        </article>
      }

      <div class="legal-footer-nav">
        <a routerLink="/terms" class="legal-cross-link">
          <app-icon name="file-text" [size]="16" />
          <span>{{ 'legal.termsLink' | t }}</span>
        </a>
      </div>
    </div>
  `,
  styles: `
    .legal-page {
      max-width: 760px;
      padding-bottom: 48px;
    }

    .legal-header {
      margin: 16px 0 24px;
      padding-bottom: 16px;
      border-bottom: 2px solid var(--border-strong);
    }

    .legal-tag {
      font-family: var(--font-display);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: var(--accent);
    }

    .legal-title {
      margin: 4px 0 6px;
      font-family: var(--font-display);
      font-size: clamp(1.75rem, 4.5vw, 2.25rem);
      font-weight: 800;
      text-transform: uppercase;
      color: var(--text-primary);
    }

    .legal-meta {
      margin: 0;
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .legal-article {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .legal-section {
      background-color: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 18px 20px;

      h2 {
        margin: 0 0 10px;
        font-family: var(--font-display);
        font-size: 1.15rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: var(--text-primary);
      }

      p,
      li {
        margin: 0;
        font-size: 0.925rem;
        line-height: 1.6;
        color: var(--text-secondary);
      }

      ul {
        margin: 0;
        padding-left: 18px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      a {
        color: var(--accent);
        font-weight: 600;
        text-decoration: underline;
      }

      code {
        font-size: 0.85em;
        padding: 1px 5px;
        border-radius: var(--radius-xs);
        background-color: var(--surface-subtle);
      }
    }

    .legal-footer-nav {
      margin-top: 24px;
      display: flex;
      justify-content: flex-end;
    }

    .legal-cross-link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      color: var(--text-primary);
      font-size: 0.875rem;
      font-weight: 600;
      text-decoration: none;

      &:hover {
        border-color: var(--border-hover);
        background-color: var(--surface-hover);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PrivacyPolicyComponent {
  readonly languageService = inject(LanguageService);
  readonly appName = environment.appName;
  readonly contactEmail = environment.contactEmail;
}
