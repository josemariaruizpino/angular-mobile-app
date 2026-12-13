import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NavigationService } from '../../core/services/navigation.service';
import { SideboardService } from '../../core/services/sideboard.service';
import { MAGIC_FORMATS, getMagicFormatLabel } from '../../core/data/magic-formats';
import { MagicFormat } from '../../core/models/sideboard.model';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { BackLinkComponent } from '../../shared/components/back-link/back-link.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [IconComponent, BackLinkComponent, TranslatePipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent {
  private readonly navService = inject(NavigationService);
  private readonly router = inject(Router);
  readonly sideboardService = inject(SideboardService);

  readonly formats = MAGIC_FORMATS;
  readonly activeFormat = signal<MagicFormat>('pauper');
  readonly activeFormatLabel = computed(() => getMagicFormatLabel(this.activeFormat()));

  readonly currentTopDecks = computed(() => {
    const format = this.activeFormat();
    return this.sideboardService
      .decks()
      .filter((deck) => (deck.format ?? 'pauper') === format)
      .slice(0, 6);
  });

  readonly totalDecksCount = computed(() => this.sideboardService.decks().length);

  setHomeFormat(format: MagicFormat): void {
    this.activeFormat.set(format);
    this.sideboardService.setFormat(format);
  }

  navigateToFormat(format: MagicFormat): void {
    this.sideboardService.setFormat(format);
    this.router.navigate(['/sideboard']);
  }

  openMenu(): void {
    this.navService.openDrawer();
  }
}
