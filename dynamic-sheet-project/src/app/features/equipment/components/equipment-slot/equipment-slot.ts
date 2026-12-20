import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface EquipmentOption {
  readonly id: string;
  readonly label: string;
}

@Component({
  selector: 'app-equipment-slot',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './equipment-slot.html',
})
export class EquipmentSlotSelect {
  public readonly controlId = input.required<string>();
  public readonly label = input.required<string>();
  public readonly options = input.required<readonly EquipmentOption[]>();
  public readonly selectedId = input<string | null>(null);
  public readonly emptyLabel = input<string>('None');
  public readonly lockedText = input<string | null>(null);

  public readonly selectedIdChange = output<string | null>();

  protected onSelectionChange(rawValue: string): void {
    this.selectedIdChange.emit(rawValue || null);
  }
}
