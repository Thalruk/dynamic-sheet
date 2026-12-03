import { Component, input, output } from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect, MatSelectChange } from '@angular/material/select';
import { THEME_OPTIONS, ThemeMode } from '../../../../core/models/theme.model';

@Component({
  selector: 'app-settings-tab',
  standalone: true,
  imports: [MatFormField, MatLabel, MatSelect, MatOption],
  templateUrl: './settings-tab.html',
})
export class SettingsTab {
  public readonly themeMode = input.required<ThemeMode>();
  public readonly themeChange = output<ThemeMode>();

  protected readonly themeOptions = THEME_OPTIONS;

  protected onThemeSelectionChange(event: MatSelectChange<ThemeMode>): void {
    this.themeChange.emit(event.value);
  }
}
