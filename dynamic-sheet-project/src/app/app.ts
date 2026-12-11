import {
  Component,
  computed,
  effect,
  HostListener,
  inject,
  signal,
  WritableSignal,
} from '@angular/core';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { ThemeMode, toColorScheme } from './core/models/theme.model';
import { CharacterService } from './core/services/character.service';
import { CharactersTab } from './features/characters/components/characters-tab/characters-tab';
import { EquipmentTab } from './features/equipment/components/equipment-tab/equipment-tab';
import { GeneralTab } from './features/general/components/general-tab/general-tab';
import { SettingsTab } from './features/settings/components/settings-tab/settings-tab';
import { StorageService } from './core/services/storage.service';
import { ModalStateService } from './core/services/modal-state.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MatTabGroup, MatTab, CharactersTab, GeneralTab, EquipmentTab, SettingsTab],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Dynamic RPG Sheet');
  protected readonly characterService = inject(CharacterService);
  protected readonly storageService = inject(StorageService);

  public readonly themeMode: WritableSignal<ThemeMode> = signal('dark');
  public readonly selectedTabIndex: WritableSignal<number> = signal(0);
  public readonly hasActiveCharacter = computed(() =>
    Boolean(this.characterService.activeCharacter()),
  );

  constructor() {
    effect(() => {
      document.body.style.colorScheme = toColorScheme(this.themeMode());
    });
  }

  public setTheme(mode: ThemeMode): void {
    this.themeMode.set(mode);
  }

  public openActiveCharacterTab(): void {
    this.selectedTabIndex.set(1);
  }

  private readonly modalStateService = inject(ModalStateService);

  @HostListener('window:keydown', ['$event'])
  protected onWindowKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }

    const tabIndex = this.mapDigitToTabIndex(event.key);
    if (tabIndex === null) {
      return;
    }

    if (this.modalStateService.hasOpenModal()) {
      return;
    }

    if (this.isTypingOrFormControlFocused(event.target)) {
      return;
    }

    if (!this.canSelectTab(tabIndex)) {
      return;
    }

    event.preventDefault();
    this.selectedTabIndex.set(tabIndex);
  }

  private mapDigitToTabIndex(key: string): number | null {
    switch (key) {
      case '1':
        return 0;
      case '2':
        return 1;
      case '3':
        return 2;
      case '4':
        return 3;
      case '5':
        return 4;
      default:
        return null;
    }
  }

  private canSelectTab(index: number): boolean {
    if (index === 0 || index === 4) {
      return true;
    }

    return this.hasActiveCharacter();
  }

  private isTypingOrFormControlFocused(target: EventTarget | null): boolean {
    const active =
      (target instanceof HTMLElement ? target : null) ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    if (!active) {
      return false;
    }

    if (active.isContentEditable) {
      return true;
    }

    const tagName = active.tagName.toUpperCase();
    if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
      return true;
    }

    return Boolean(
      active.closest(
        'input, textarea, select, [contenteditable="true"], .mat-mdc-select-panel, .cdk-overlay-pane, [role="dialog"]',
      ),
    );
  }
}
