import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LanguageService } from '../../core/services/language.service';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-terms-of-service',
  standalone: true,
  imports: [RouterLink, BackLinkComponent, IconComponent, TranslatePipe],
  template: `
    <div class="mobile-container legal-page">
      <app-back-link link="/welcome" [target]="appName" />

      <header class="legal-header">
        <span class="legal-tag">AVISO LEGAL • TERMS OF SERVICE</span>
        <h1 class="legal-title">{{ 'legal.termsTitle' | t }}</h1>
        <p class="legal-meta">{{ 'legal.lastUpdated' | t }}: 2026-12-12</p>
      </header>

      @if (languageService.lang() === 'es') {
        <article class="legal-article">
          <section class="legal-section">
            <h2>1. Objeto de la aplicación</h2>
            <p>
              <strong>{{ appName }}</strong> ofrece guías de metajuego, listas de mazos y planes de banquillo
              con fines informativos y recreativos para jugadores de juegos de cartas coleccionables (TCG).
            </p>
          </section>

          <section class="legal-section">
            <h2>2. Cuentas y acceso como invitado</h2>
            <p>
              Puedes utilizar la aplicación libremente en modo invitado o iniciar sesión mediante tu cuenta
              de Google para habilitar funciones personalizadas. Eres responsable de mantener el acceso seguro
              a tu dispositivo y cuenta, y puedes cerrar sesión o eliminar tu cuenta en cualquier momento desde
              <a routerLink="/settings">Ajustes</a>.
            </p>
          </section>

          <section class="legal-section">
            <h2>3. Propiedad intelectual y marcas de terceros</h2>
            <p>
              <strong>{{ appName }}</strong> es un proyecto independiente creado por la comunidad y no está
              afiliado, respaldado ni patrocinado por los editores oficiales de los juegos mostrados.
              Magic: The Gathering (Wizards of the Coast), Riftbound (Riot Games), Cyberpunk TCG (CD PROJEKT RED /
              WeirdCo), Disney Lorcana (Disney / Ravensburger) y Pokémon TCG (The Pokémon Company / Nintendo) son
              marcas registradas de sus respectivos propietarios.
            </p>
          </section>

          <section class="legal-section">
            <h2>4. Uso aceptable</h2>
            <p>
              Te comprometes a utilizar la aplicación de forma lícita, sin intentar vulnerar sus mecanismos de
              autenticación, realizar extracciones automatizadas abusivas ni interferir en su funcionamiento.
            </p>
          </section>

          <section class="legal-section">
            <h2>5. Disponibilidad y responsabilidad</h2>
            <p>
              La aplicación se proporciona «tal cual». Aunque actualizamos periódicamente el metajuego y las listas,
              no garantizamos la ausencia de errores ni la disponibilidad ininterrumpida de servicios de terceros.
            </p>
          </section>

          <section class="legal-section">
            <h2>6. Contacto</h2>
            <p>
              Para cualquier consulta legal o notificación de derechos, escribe a
              <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>.
            </p>
          </section>
        </article>
      } @else {
        <article class="legal-article">
          <section class="legal-section">
            <h2>1. Purpose of the Application</h2>
            <p>
              <strong>{{ appName }}</strong> provides metagame guides, decklists, and sideboard plans for
              informational and recreational purposes for Trading Card Game (TCG) players.
            </p>
          </section>

          <section class="legal-section">
            <h2>2. Accounts & Guest Access</h2>
            <p>
              You may use the application in guest mode or sign in with Google to enable personalized features.
              You are responsible for keeping your device and account secure, and you may sign out or permanently
              delete your account at any time from <a routerLink="/settings">Settings</a>.
            </p>
          </section>

          <section class="legal-section">
            <h2>3. Intellectual Property & Third-Party Trademarks</h2>
            <p>
              <strong>{{ appName }}</strong> is an independent fan-made project and is not affiliated with,
              endorsed by, or sponsored by the official publishers of the featured games. Magic: The Gathering
              (Wizards of the Coast), Riftbound (Riot Games), Cyberpunk TCG (CD PROJEKT RED / WeirdCo),
              Disney Lorcana (Disney / Ravensburger), and Pokémon TCG (The Pokémon Company / Nintendo) are
              trademarks of their respective owners.
            </p>
          </section>

          <section class="legal-section">
            <h2>4. Acceptable Use</h2>
            <p>
              You agree to use the app lawfully and not to attempt to bypass authentication mechanisms,
              perform abusive automated scraping, or disrupt service operation.
            </p>
          </section>

          <section class="legal-section">
            <h2>5. Availability & Disclaimer</h2>
            <p>
              The application is provided "as is". While we regularly update metagame guides and decklists,
              we do not guarantee error-free content or uninterrupted availability of third-party services.
            </p>
          </section>

          <section class="legal-section">
            <h2>6. Contact</h2>
            <p>
              For any legal inquiries or notices, contact
              <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>.
            </p>
          </section>
        </article>
      }

      <div class="legal-footer-nav">
        <a routerLink="/privacy" class="legal-cross-link">
          <app-icon name="shield" [size]="16" />
          <span>{{ 'legal.privacyLink' | t }}</span>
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

      p {
        margin: 0;
        font-size: 0.925rem;
        line-height: 1.6;
        color: var(--text-secondary);
      }

      a {
        color: var(--accent);
        font-weight: 600;
        text-decoration: underline;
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
export class TermsOfServiceComponent {
  readonly languageService = inject(LanguageService);
  readonly appName = environment.appName;
  readonly contactEmail = environment.contactEmail;
}
