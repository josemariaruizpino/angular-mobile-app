import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { NavigationItem } from '../models/navigation-item.model';
import { LanguageService } from './language.service';
import { FavoritesService } from './favorites.service';
import { CollectionService } from './collection.service';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private readonly router = inject(Router);
  private readonly lang = inject(LanguageService);
  private readonly favorites = inject(FavoritesService);
  private readonly collection = inject(CollectionService);

  // Navegación principal de la app (reactiva al idioma y contadores)
  readonly items = computed<NavigationItem[]>(() => {
    const favCount = this.favorites.count();
    const colCount = this.collection.uniqueOwnedCount();
    return [
      {
        id: 'home',
        label: this.lang.translate('nav.home.label'),
        path: '/magic',
        icon: 'home',
        description: this.lang.translate('nav.home.desc')
      },
      {
        id: 'favorites',
        label: this.lang.translate('nav.favorites.label'),
        path: '/favorites',
        icon: 'star',
        badge: favCount > 0 ? String(favCount) : undefined,
        description: this.lang.translate('nav.favorites.desc')
      },
      {
        id: 'collection',
        label: this.lang.translate('nav.collection.label'),
        path: '/collection',
        icon: 'layers',
        badge: colCount > 0 ? String(colCount) : undefined,
        description: this.lang.translate('nav.collection.desc')
      },
      {
        id: 'players',
        label: this.lang.translate('nav.players.label'),
        path: '/players',
        icon: 'users',
        badge: this.lang.translate('nav.players.badge'),
        description: this.lang.translate('nav.players.desc')
      }
    ];
  });

  // Estado del menú hamburguesa (drawer)
  private readonly _isDrawerOpen = signal<boolean>(false);
  private readonly _currentUrl = signal<string>(this.router.url);

  // Señales públicas de solo lectura
  readonly isDrawerOpen = this._isDrawerOpen.asReadonly();
  readonly currentUrl = this._currentUrl.asReadonly();

  // Item actualmente activo calculado reactivamente
  readonly activeItem = computed(() => {
    const url = this._currentUrl();
    const list = this.items();
    return list.find((item) => url.startsWith(item.path)) ?? list[0];
  });

  constructor() {
    // Al cambiar de ruta, cerramos automáticamente el drawer lateral en móvil y hacemos scroll al inicio
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this._currentUrl.set(event.urlAfterRedirects);
        this.closeDrawer();
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
      });
  }

  toggleDrawer(): void {
    const nextState = !this._isDrawerOpen();
    this.setDrawerState(nextState);
  }

  openDrawer(): void {
    this.setDrawerState(true);
  }

  closeDrawer(): void {
    this.setDrawerState(false);
  }

  private setDrawerState(isOpen: boolean): void {
    this._isDrawerOpen.set(isOpen);
    this.syncBodyScrollLock(isOpen);
  }

  private syncBodyScrollLock(locked: boolean): void {
    if (typeof document !== 'undefined') {
      if (locked) {
        document.body.classList.add('drawer-locked');
      } else {
        document.body.classList.remove('drawer-locked');
      }
    }
  }
}
