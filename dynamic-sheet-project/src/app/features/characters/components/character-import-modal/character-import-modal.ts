import { Component, output } from '@angular/core';

@Component({
  selector: 'app-character-import-modal',
  standalone: true,
  templateUrl: './character-import-modal.html',
})
export class CharacterImportModal {
  public readonly closed = output<void>();

  protected onClose(): void {
    this.closed.emit();
  }
}
