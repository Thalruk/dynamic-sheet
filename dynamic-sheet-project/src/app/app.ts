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
import { ModalStateService } from './core/services/modal-state.service';
import { StorageService } from './core/services/storage.service';
import { CharactersTab } from './features/characters/components/characters-tab/characters-tab';
import { EquipmentTab } from './features/equipment/components/equipment-tab/equipment-tab';
import { GeneralTab } from './features/general/components/general-tab/general-tab';
import { SettingsTab } from './features/settings/components/settings-tab/settings-tab';
import { EffectsTab } from './features/effects/components/effects-tab/effects-tab';

const TAB_INDEX_BY_DIGIT: Readonly<Record<string, number>> = {
  '1': 0, // Characters
  '2': 1, // General
  '3': 2, // Equipment
  '4': 3, // Spellcasting (currently disabled)
  '5': 4, // Effects
  '6': 5, // Settings
};

const ALWAYS_AVAILABLE_TAB_INDICES = new Set<number>([0, 5]);
const DISABLED_TAB_INDICES = new Set<number>([3]);

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MatTabGroup, MatTab, CharactersTab, GeneralTab, EquipmentTab, SettingsTab, EffectsTab],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Dynamic RPG Sheet');

  protected readonly characterService = inject(CharacterService);
  protected readonly storageService = inject(StorageService);
  private readonly modalStateService = inject(ModalStateService);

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

  @HostListener('window:keydown', ['$event'])
  protected onWindowKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }

    const tabIndex = TAB_INDEX_BY_DIGIT[event.key];
    if (tabIndex === undefined) {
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

  private canSelectTab(index: number): boolean {
    if (DISABLED_TAB_INDICES.has(index)) {
      return false;
    }

    return ALWAYS_AVAILABLE_TAB_INDICES.has(index) || this.hasActiveCharacter();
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
