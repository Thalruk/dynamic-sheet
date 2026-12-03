import { Component, input, output } from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect, MatOption } from '@angular/material/select';
import { THEME_OPTIONS, ThemeMode } from '../../../../core/models/theme.model';

@Component({
  selector: 'app-settings-tab',
  imports: [MatFormField, MatLabel, MatSelect, MatOption],
  templateUrl: './settings-tab.html',
})
export class SettingsTab {
  public readonly themeMode = input.required<ThemeMode>();
  public readonly themeChange = output<ThemeMode>();

  protected readonly themeOptions = THEME_OPTIONS;
}
